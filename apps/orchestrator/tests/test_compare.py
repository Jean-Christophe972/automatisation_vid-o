"""/comparer : 3 modèles d'images, même scène, mascotte en référence ; un modèle en panne n'arrête pas les autres."""
import json

import httpx

from contentmachine import compare
from contentmachine.fal import FalClient, FalError
from contentmachine.telegram import TelegramClient


class FakeFal:
    def __init__(self, broken=()):
        self.broken, self.calls = set(broken), []

    def run(self, model, body, out, price=0.0):
        self.calls.append((model, body))
        if model in self.broken:
            raise FalError(f"{model} : HTTP 422")
        out.write_bytes(b"\x89PNG fake")
        return out, f"https://fal.test/{out.name}"


class FakeRenderer:
    def __init__(self):
        self.calls = []

    def render_composition(self, composition, props, files, out, workdir, tag):
        self.calls.append((composition, props, files))
        out.write_bytes(b"mp4")
        return out


class FakeClient:
    def __init__(self):
        self.sent = []

    def send_message(self, chat, text):
        self.sent.append(("message", text))

    def send_photos(self, chat, photos, caption):
        self.sent.append(("photos", len(photos), caption))

    def send_video(self, chat, video, caption):
        self.sent.append(("video", caption))


def test_reference_image_is_shipped_and_sent_to_every_model():
    assert compare.mascot_ref().is_file()
    ref = compare.ref_data_uri()
    assert ref.startswith("data:image/png;base64,")
    for c in compare.CANDIDATES:
        body = compare.body_for(c, "a scene", ref)
        assert body["image_urls"] == [ref] and "orange cap" in body["prompt"] and body["prompt"].endswith("a scene")


def test_comparison_sends_album_and_reel_per_model_and_survives_a_broken_model(tmp_path):
    broken = compare.CANDIDATES[1].model
    fal, renderer, client = FakeFal(broken=[broken]), FakeRenderer(), FakeClient()
    total = compare.run_comparison(fal, renderer, client, 1, tmp_path)
    kinds = [s[0] for s in client.sent]
    assert kinds.count("photos") == 2 and kinds.count("video") == 2        # 2 modèles sur 3 ont marché
    assert any(s[0] == "message" and "aucune image" in s[1] for s in client.sent)
    assert len(fal.calls) == 3 * len(compare.SHOTS)
    ok = [c for c in compare.CANDIDATES if c.model != broken]
    assert abs(total - sum(c.price for c in ok) * len(compare.SHOTS)) < 1e-9
    comp, props, files = renderer.calls[0]
    assert comp == "ImageReel" and props["images"] == list(files) and len(props["captions"]) == len(compare.SHOTS)


def test_fal_run_and_telegram_album_requests(tmp_path):
    seen = []

    def fal_handler(req):
        seen.append(req)
        if req.method == "POST":
            return httpx.Response(200, json={"images": [{"url": "https://cdn.fal.test/a.png"}]})
        return httpx.Response(200, content=b"img")

    fal = FalClient(api_key="k", http=httpx.Client(transport=httpx.MockTransport(fal_handler)))
    path, url = fal.run("fal-ai/nano-banana/edit", {"prompt": "p", "image_urls": ["data:x"]}, tmp_path / "a.png", 0.04)
    assert path.read_bytes() == b"img" and url.endswith("a.png") and abs(fal.spent - 0.04) < 1e-9
    assert json.loads(seen[0].content)["image_urls"] == ["data:x"]

    sent = []

    def tg_handler(req):
        sent.append(req)
        return httpx.Response(200, json={"ok": True, "result": [{"message_id": 1}]})

    tg = TelegramClient("t", http=httpx.Client(transport=httpx.MockTransport(tg_handler)))
    imgs = []
    for i in range(3):
        p = tmp_path / f"i{i}.png"
        p.write_bytes(b"x")
        imgs.append(p)
    tg.send_photos(1, imgs, "légende")
    body = sent[0].content.decode("latin-1")
    assert "sendMediaGroup" in str(sent[0].url) and "attach://p2" in body


class LevelFal(FakeFal):
    def __init__(self, broken=(), clips_ok=True):
        super().__init__(broken)
        self.spent, self.clips_ok, self.submitted = 0.0, clips_ok, []

    def run(self, model, body, out, price=0.0):
        r = super().run(model, body, out, price)
        self.spent += price
        return r

    def submit_video(self, url, prompt, frames):
        self.submitted.append((url, prompt, frames))
        return {"frames": frames}

    def poll_videos(self, jobs, out_dir, timeout_s=0):
        if not self.clips_ok:
            return {}
        self.spent += 0.06 * len(jobs)
        done = {}
        for k in jobs:
            p = out_dir / f"anim_{k}.mp4"
            p.write_bytes(b"mp4")
            done[k] = p
        return done


def test_levels_sends_level2_then_level3(tmp_path):
    fal, renderer, client = LevelFal(), FakeRenderer(), FakeClient()
    total = compare.run_levels(fal, renderer, client, 1, tmp_path)
    assert [s[0] for s in client.sent] == ["video", "video"]
    assert "NIVEAU 2" in client.sent[0][1] and "NIVEAU 3" in client.sent[1][1] and "Mixte" in client.sent[1][1]
    (c2, p2, f2), (c3, p3, f3) = renderer.calls
    assert c2 == c3 == "LevelReel"
    assert all(s.get("plate") and s.get("cutout") and s.get("motion") for s in p2["shots"])
    assert all(s.get("video") for s in p3["shots"]) and set(f3) >= {s["video"] for s in p3["shots"]}
    assert len(fal.submitted) == len(compare.SHOTS)
    assert total > 0


def test_levels_survive_cutout_and_animation_failures(tmp_path):
    fal = LevelFal(broken=[compare.CUTOUT_MODEL], clips_ok=False)
    renderer, client = FakeRenderer(), FakeClient()
    compare.run_levels(fal, renderer, client, 1, tmp_path)
    p2 = renderer.calls[0][1]
    assert all("cutout" not in s for s in p2["shots"])          # repli : caméra seule
    assert client.sent[0][0] == "video" and "0/4 plans détourés" in client.sent[0][1]
    assert client.sent[-1] == ("message", "⚠️ Niveau 3 : aucune animation IA n'a abouti.")
