"""v0.6 : découpage en plans (LLM + repli), données pour Remotion, schéma partagé, rendu (optionnel)."""
import json
import os
import shutil
from pathlib import Path

import jsonschema
import pytest

from contentmachine import stickman
from contentmachine.stickman import (allowed, auto_plan, build_props, check_plan, make_two_parts, plan_shots,
                                     validate_props)
from contentmachine.story2 import MAX_SCENES, MIN_SCENES, norm

STORY = json.loads((Path(__file__).parent / "fixtures" / "mensonge_story.json").read_text(encoding="utf-8"))


class PlanLLM:
    """LLM simulé : renvoie le découpage heuristique « habillé » comme le ferait un bon modèle."""

    def __init__(self, mutate=None):
        self.mutate, self.calls = mutate, 0

    def generate_json(self, prompt):
        self.calls += 1
        part = 1 if "(partie 1)" in prompt else 2
        scenes = [dict(s) for s in auto_plan(STORY[f"part{part}"])]
        if self.mutate:
            self.mutate(scenes, self.calls)
        return {"scenes": scenes}


def test_schema_lists_match_remotion():
    assert "walk" in allowed("pose") and "kitchen" in allowed("decor") and "euphoric" in allowed("expression")


@pytest.mark.parametrize("part", [1, 2])
def test_auto_plan_keeps_text_word_for_word(part):
    plan = auto_plan(STORY[f"part{part}"])
    assert MIN_SCENES <= len(plan) <= MAX_SCENES
    assert check_plan(plan, STORY[f"part{part}"]) == []
    for s in plan:
        assert s["pose"] in allowed("pose") and s["expression"] in allowed("expression")
        assert s["decor"] in allowed("decor")


def test_plan_shots_coerces_unknown_values():
    def bad_values(scenes, _):
        scenes[0].update(pose="backflip", expression="smug", decor="moon", bubble="X" * 60, camera="drone")
        scenes[1]["other"] = {"expression": "angry", "pose": "nope"}
    plan = plan_shots(PlanLLM(bad_values), STORY, 1)
    first = plan[0]
    assert first["pose"] == "stand" and first["expression"] == "neutral" and first["decor"] in allowed("decor")
    assert "bubble" not in first and "camera" not in first
    assert plan[1]["other"] == {"expression": "angry"}


def test_plan_shots_retries_then_falls_back():
    def reworded(scenes, _):
        scenes[0]["text"] = "Texte reformulé par erreur."
    llm = PlanLLM(reworded)
    plan = plan_shots(llm, STORY, 2)
    assert llm.calls == 3                                   # 3 essais refusés…
    assert norm(" ".join(s["text"] for s in plan)) == norm(STORY["part2"])   # …puis repli heuristique


def test_build_props_valid_and_timed():
    plan = auto_plan(STORY["part1"])
    n = len(plan)
    bounds = [(i * 5.0, (i + 1) * 5.0) for i in range(n)]
    props = build_props(STORY, 1, plan, bounds, voice_s=n * 5.0, audio_name="voix_p1.wav")
    validate_props(props)
    assert props["duration_s"] == pytest.approx(n * 5.0 + stickman.END_HOLD_S)
    assert props["shots"][-1]["end"] == props["duration_s"]
    joined = " ".join(w["text"].replace("\u00a0", " ") for w in props["words"])
    assert joined.split() == " ".join(s["text"] for s in plan).split()
    assert not any(w["text"] in ("?", "!", ":") for w in props["words"])   # jamais de ponctuation seule
    assert all(a["end"] <= b["start"] + 1e-6 for a, b in zip(props["words"], props["words"][1:]))


def test_props_rejected_when_out_of_schema():
    plan = auto_plan(STORY["part1"])
    bounds = [(i * 5.0, (i + 1) * 5.0) for i in range(len(plan))]
    props = build_props(STORY, 1, plan, bounds, voice_s=len(plan) * 5.0, audio_name="voix_p1.wav")
    props["shots"][0]["pose"] = "moonwalk"
    with pytest.raises(jsonschema.ValidationError):
        validate_props(props)


class FakeRenderer:
    def __init__(self):
        self.props = []

    def render(self, props, audio, out, workdir):
        self.props.append(props)
        out.write_bytes(b"")
        return out


@pytest.mark.skipif(shutil.which("ffmpeg") is None, reason="ffmpeg requis")
def test_make_two_parts_pipeline_with_fake_renderer(tmp_path, monkeypatch):
    from contentmachine.qa import QAReport
    monkeypatch.setattr(stickman, "run_qa", lambda path, profile: QAReport(path=str(path), profile=profile))
    r = FakeRenderer()
    res = make_two_parts(PlanLLM(), stickman.ToneVoice(), story=STORY, out_dir=tmp_path, renderer=r)
    assert [p.part for p in res.parts] == [1, 2]
    for props in r.props:
        validate_props(props)
        assert 55 <= props["duration_s"] <= 95                 # 61-90 s visés, débit ajusté
        assert (tmp_path / f"public_p{props['part']}").exists() is False   # le faux rendu ne copie rien


@pytest.mark.skipif(not os.environ.get("REMOTION_E2E"), reason="rendu Remotion réel : REMOTION_E2E=1")
def test_real_remotion_render(tmp_path):
    res = make_two_parts(PlanLLM(), stickman.ToneVoice(), story=STORY, out_dir=tmp_path)
    for p in res.parts:
        assert p.video.is_file() and p.qa.passed, p.qa.summary()


def test_story_renderer_defaults_to_illustrated(monkeypatch):
    from contentmachine.api import story_renderer
    monkeypatch.delenv("STORY_RENDERER", raising=False)
    assert story_renderer() == "illustre"
    monkeypatch.setenv("STORY_RENDERER", "FAL")
    assert story_renderer() == "fal"
    monkeypatch.setenv("STORY_RENDERER", "vectoriel")
    assert story_renderer() == "vectoriel"
    monkeypatch.setenv("STORY_RENDERER", "n'importe quoi")
    assert story_renderer() == "illustre"


def test_word_range_follows_voice_speed(monkeypatch):
    from contentmachine.story2 import MAX_WORDS, MIN_WORDS, word_range
    for k in ("VOICE_WORDS_PER_S", "ELEVENLABS_API_KEY", "ELEVENLABS_VOICE_ID"):
        monkeypatch.delenv(k, raising=False)
    assert word_range() == (MIN_WORDS, MAX_WORDS)                    # voix Gemini
    monkeypatch.setenv("ELEVENLABS_API_KEY", "k")
    monkeypatch.setenv("ELEVENLABS_VOICE_ID", "v")
    lo, hi = word_range()                                            # ElevenLabs Flash, ~2,7 mots/s
    assert 175 <= lo < hi <= 220
    monkeypatch.setenv("VOICE_WORDS_PER_S", "2.0")
    assert word_range() == (132, 160)


@pytest.mark.skipif(shutil.which("ffmpeg") is None, reason="ffmpeg requis")
def test_too_short_voice_is_rejected_before_rendering(tmp_path):
    """Régression 30/11 : avec ElevenLabs, les parties faisaient 54 s et n'étaient refusées qu'après le rendu."""
    from contentmachine.pipeline import StoryTooLong, StoryTooShort
    short = dict(STORY, part1=" ".join(STORY["part1"].split()[:90]))
    r = FakeRenderer()
    with pytest.raises(StoryTooShort) as err:
        make_two_parts(PlanLLM(), stickman.ToneVoice(), story=short, out_dir=tmp_path, renderer=r)
    assert isinstance(err.value, StoryTooLong)                       # même traitement côté /histoire : réécriture
    assert r.props == []                                             # aucun rendu lancé pour rien
