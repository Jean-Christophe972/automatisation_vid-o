"""v0.7 : histoire illustrée par IA et animée en 2,5D (niveau 2)."""
import json
import shutil
from pathlib import Path

import pytest

from contentmachine import illustrated
from contentmachine.fal import FalError
from contentmachine.stickman import ToneVoice
from contentmachine.story2 import norm

STORY = json.loads((Path(__file__).parent / "fixtures" / "mensonge_story.json").read_text(encoding="utf-8"))


class PlanLLM:
    def __init__(self, mutate=None):
        self.mutate, self.calls = mutate, 0

    def generate_json(self, prompt):
        self.calls += 1
        part = 1 if "(partie 1)" in prompt else 2
        scenes = [dict(s) for s in illustrated.auto_plan(STORY[f"part{part}"])]
        if self.mutate:
            self.mutate(scenes)
        return {"scenes": scenes}


class FakeFal:
    def __init__(self, fail_every=0, cutout_broken=False):
        self.n, self.fail_every, self.cutout_broken, self.spent, self.prompts = 0, fail_every, cutout_broken, 0.0, []

    def run(self, model, body, out, price=0.0):
        self.n += 1
        if model == illustrated.CUTOUT_MODEL and self.cutout_broken:
            raise FalError("birefnet : HTTP 500")
        if self.fail_every and "Scene:" in body.get("prompt", "") and self.n % self.fail_every == 0:
            raise FalError("klein : HTTP 422")
        self.prompts.append(body.get("prompt", ""))
        out.write_bytes(b"png")
        self.spent += price
        return out, f"https://fal.test/{out.name}"


class FakeRenderer:
    def __init__(self):
        self.calls = []

    def render_composition(self, comp, props, files, out, workdir, tag):
        self.calls.append((comp, props, files))
        out.write_bytes(b"mp4")
        return out


def test_plan_coerces_motion_fx_and_requires_scene():
    def bad(scenes):
        scenes[0].update(motion="moonwalk", fx="explosion")
    plan = illustrated.plan_shots(PlanLLM(bad), STORY, 1)
    assert plan[0]["motion"] == "idle" and plan[0]["fx"] == "none"
    assert all(s["scene"] for s in plan)
    assert norm(" ".join(s["text"] for s in plan)) == norm(STORY["part1"])


def test_illustrate_reuses_neighbour_image_and_falls_back_to_camera(tmp_path):
    plan = illustrated.auto_plan(STORY["part1"])
    visuals, files = illustrated.illustrate(FakeFal(fail_every=7, cutout_broken=True), plan, STORY, tmp_path, 1)
    assert len(visuals) == len(plan) and all(v.get("image") for v in visuals)
    assert all("cutout" not in v and "plate" not in v for v in visuals)       # détourage en panne : caméra seule
    assert set(files) >= {v["image"] for v in visuals}


def test_illustrate_builds_2_5d_layers_with_mascot_reference(tmp_path):
    fal = FakeFal()
    plan = illustrated.auto_plan(STORY["part2"])
    visuals, files = illustrated.illustrate(fal, plan, STORY, tmp_path, 2)
    assert all(v.get("plate") and v.get("cutout") for v in visuals)
    scene_prompts = [p for p in fal.prompts if "Scene:" in p]
    assert len(scene_prompts) == len(plan) and all("orange cap" in p and "minimal" in p for p in scene_prompts)


@pytest.mark.skipif(shutil.which("ffmpeg") is None, reason="ffmpeg requis")
def test_two_illustrated_parts(tmp_path, monkeypatch):
    from contentmachine.qa import QAReport
    monkeypatch.setattr(illustrated, "run_qa", lambda path, profile: QAReport(path=str(path), profile=profile))
    fal, r = FakeFal(), FakeRenderer()
    res = illustrated.make_two_parts(PlanLLM(), ToneVoice(), fal, story=STORY, out_dir=tmp_path, renderer=r)
    assert [p.part for p in res.parts] == [1, 2] and res.cost_usd > 0
    for comp, props, files in r.calls:
        assert comp == "IllustratedPart" and props["audio"] in files
        assert props["shots"][-1]["end"] == props["duration_s"]
        assert all(s["image"] in files for s in props["shots"])
