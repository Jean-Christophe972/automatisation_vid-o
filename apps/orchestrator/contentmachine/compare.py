"""Comparatif de modèles d'images IA (commande Telegram /comparer).

Même scène (4 plans de « Le Crayon Magique »), même mascotte en référence, 3 modèles fal :
pour chacun, un album des 4 images avec coût et temps, puis un aperçu animé par Remotion.
Un modèle en panne n'empêche pas les autres d'être envoyés.
"""
from __future__ import annotations

import base64
import logging
import time
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
from pathlib import Path

from . import config
from .fal import FalError, frames_for

log = logging.getLogger(__name__)

ROOT = Path(__file__).resolve().parents[3]

STYLE = (
    "Vibrant 2D cartoon illustration for a vertical TikTok story, polished animated-series quality, "
    "bold clean black outlines, rich flat colors with soft cel shading, warm cinematic lighting, "
    "detailed and lively background, dynamic camera angle, expressive exaggerated poses. "
    "MAIN CHARACTER: exactly the character from the reference image (a stick figure with a big round white "
    "head, a bright orange cap, big expressive cartoon eyes, thin black limbs and a small black t-shirt with an "
    "orange dot). Keep his design identical, only the pose and expression change. "
    "No text, no letters, no logos, no watermark. Scene: "
)

SHOTS = [
    ("Night in a small messy bedroom lit by a desk lamp. The main character sits at his desk drawing with a "
     "glowing magic pencil; a real fifty-euro banknote is popping out of the paper in a burst of sparkles. "
     "He is amazed, eyes wide open.", "Tu dessines un billet… et il devient réel."),
    ("The same bedroom, three days later, full of luxury items: a game console, rare sneakers, three steaming "
     "pizzas. The main character jumps with joy, arms up. His best friend, a stick figure with brown hair and a "
     "blue t-shirt, stands in the doorway with his jaw dropped.", "Trois jours plus tard, ta chambre déborde."),
    ("The same bedroom at night. A chaotic monster made of scribbly crayon lines bursts out of a big piece of "
     "cardboard and jumps on the bed. The main character recoils in terror.", "Mais ton dessin raté prend vie…"),
    ("The living room the next evening. A giant ninja cat with a sword lounges on the sofa eating pizza. The "
     "main character stands next to him, exhausted and annoyed.", "Et ton chat ninja refuse de partir."),
]


@dataclass
class Candidate:
    label: str
    model: str
    price: float          # par image, relevé sur fal le 01/12
    extra: dict = field(default_factory=dict)


CANDIDATES = [
    Candidate("FLUX.2 klein 4B", "fal-ai/flux-2/klein/4b/edit", 0.01,
              {"image_size": {"width": 720, "height": 1280}, "output_format": "png", "enable_safety_checker": True}),
    Candidate("Seedream 5 Lite", "fal-ai/bytedance/seedream/v5/lite/edit", 0.035,
              {"image_size": {"width": 1440, "height": 2560}, "output_format": "jpeg", "enable_safety_checker": True}),
    Candidate("Nano Banana", "fal-ai/nano-banana/edit", 0.039,
              {"aspect_ratio": "9:16", "output_format": "png"}),
]


def mascot_ref() -> Path:
    return Path(config.get("MASCOT_REF_PATH") or ROOT / "assets" / "characters" / "mascotte_ref.png")


def ref_data_uri() -> str:
    return "data:image/png;base64," + base64.b64encode(mascot_ref().read_bytes()).decode()


def body_for(c: Candidate, scene: str, ref: str) -> dict:
    return {"prompt": STYLE + scene, "image_urls": [ref], "num_images": 1, **c.extra}


@dataclass
class Result:
    candidate: Candidate
    images: list[Path]
    seconds: float
    errors: list[str]
    urls: list[str] = field(default_factory=list)

    @property
    def cost(self) -> float:
        return len(self.images) * self.candidate.price


def generate(fal, c: Candidate, workdir: Path, ref: str) -> Result:
    t = time.monotonic()
    slug = c.model.split("/")[-2]

    def one(i_shot):
        i, (scene, _) = i_shot
        out = workdir / f"{slug}_{i}{'.jpg' if c.extra.get('output_format') == 'jpeg' else '.png'}"
        try:
            path, url = fal.run(c.model, body_for(c, scene, ref), out, price=c.price)
            return (path, url), None
        except FalError as exc:
            return None, str(exc)

    with ThreadPoolExecutor(max_workers=4) as pool:
        res = list(pool.map(one, enumerate(SHOTS)))
    ok = [r for r, _ in res if r]
    return Result(c, [p for p, _ in ok], time.monotonic() - t, [e for _, e in res if e], [u for _, u in ok])


def reel(renderer, r: Result, workdir: Path) -> Path:
    names = {f"img{i}{p.suffix}": p for i, p in enumerate(r.images)}
    props = {"images": list(names), "seconds_per_image": 2.6,
             "hook": "Et si demain, tout ce que tu dessines devenait réel ?", "label": r.candidate.label,
             "captions": [cap for (_, cap), _p in zip(SHOTS, r.images)]}
    slug = r.candidate.model.split("/")[-2]
    return renderer.render_composition("ImageReel", props, names, workdir / f"apercu_{slug}.mp4", workdir, slug)


def run_comparison(fal, renderer, client, chat_id, workdir: Path) -> float:
    """Envoie, modèle par modèle, l'album puis l'aperçu animé. Renvoie le coût total estimé."""
    ref = ref_data_uri()
    total = 0.0
    for c in CANDIDATES:
        r = generate(fal, c, workdir, ref)
        total += r.cost
        if not r.images:
            client.send_message(chat_id, f"⚠️ {c.label} : aucune image ({'; '.join(r.errors)[:300]})")
            continue
        head = (f"🎨 {c.label} — {c.price:.3f} $ l'image · {r.seconds:.0f} s pour {len(r.images)} images"
                f" · ~{c.price * 14:.2f} $ pour une partie de 14 plans")
        if r.errors:
            head += f"\n⚠️ {len(r.errors)} image(s) ratée(s) : {r.errors[0][:120]}"
        if len(r.images) >= 2:
            client.send_photos(chat_id, r.images, head)
        else:
            client.send_message(chat_id, head)
        try:
            client.send_video(chat_id, reel(renderer, r, workdir), f"▶️ Aperçu animé — {c.label}")
        except Exception as exc:                      # l'aperçu est un bonus : on continue avec les autres
            log.warning("aperçu %s impossible : %s", c.label, exc)
            client.send_message(chat_id, f"⚠️ Aperçu animé {c.label} impossible : {str(exc)[:200]}")
    return total


# --- /niveaux : même illustrations, animation 2,5D (niveau 2) contre animation IA (niveau 3) -----------

PLATE_PROMPT = ("Remove every character, person, animal and creature from this image. Keep exactly the same room, "
                "background, objects, layout, lighting and cartoon style. Empty scene, nothing else changes.")
CUTOUT_MODEL = "fal-ai/birefnet/v2"
LEVEL2 = [("amazed", "sparkles"), ("jump", "confetti"), ("shake", "speed"), ("tired", "zzz")]
MOTIONS = [
    "The magic pencil glows, a banknote pops out of the paper in sparkles, the character leans back amazed.",
    "The character jumps with joy, arms up, his friend's jaw drops, pizzas steam.",
    "The scribble monster leaps onto the bed, the character recoils in terror, the camera shakes.",
    "The ninja cat lazily eats pizza on the sofa, the character sighs and slumps, exhausted.",
]
SECONDS = 2.6


def _level_props(shots: list[dict], label: str) -> dict:
    return {"shots": shots, "seconds_per_shot": SECONDS, "label": label,
            "hook": "Et si demain, tout ce que tu dessines devenait réel ?",
            "captions": [cap for _, cap in SHOTS[:len(shots)]]}


def level2_assets(fal, base: Result, workdir: Path) -> tuple[list[dict], dict[str, Path], float]:
    """Pour chaque illustration : décor vidé (FLUX.2 klein) + personnages détourés (BiRefNet)."""
    klein = CANDIDATES[0]

    def one(i):
        url, img = base.urls[i], base.images[i]
        shot, files, cost = {"image": f"img{i}{img.suffix}"}, {f"img{i}{img.suffix}": img}, 0.0
        try:
            plate, _ = fal.run(klein.model, {"prompt": PLATE_PROMPT, "image_urls": [url], "num_images": 1, **klein.extra},
                               workdir / f"plate{i}.png", price=klein.price)
            shot["plate"], files[f"plate{i}.png"], cost = f"plate{i}.png", plate, klein.price
            cut, _ = fal.run(CUTOUT_MODEL, {"image_url": url, "output_format": "png", "operating_resolution": "1024x1024"},
                             workdir / f"cut{i}.png")
            shot["cutout"], files[f"cut{i}.png"] = f"cut{i}.png", cut
        except FalError as exc:
            log.warning("niveau 2, plan %d : %s (repli caméra seule)", i, exc)
        shot["motion"], shot["fx"] = LEVEL2[i % len(LEVEL2)]
        return shot, files, cost

    with ThreadPoolExecutor(max_workers=4) as pool:
        res = list(pool.map(one, range(len(base.images))))
    files: dict[str, Path] = {}
    for _, f, _ in res:
        files.update(f)
    return [r[0] for r in res], files, sum(r[2] for r in res)


def run_levels(fal, renderer, client, chat_id, workdir: Path) -> float:
    """Mêmes 4 illustrations FLUX.2 klein, montées au niveau 2 puis au niveau 3 ; renvoie le coût estimé."""
    klein = CANDIDATES[0]
    base = generate(fal, klein, workdir, ref_data_uri())
    if not base.images:
        raise FalError("aucune illustration : " + "; ".join(base.errors)[:300])
    total = base.cost
    frames = frames_for(SECONDS)
    jobs = {}
    for i, url in enumerate(base.urls):                       # niveau 3 lancé d'abord : la file fal prend du temps
        try:
            jobs[str(i)] = fal.submit_video(url, MOTIONS[i % len(MOTIONS)], frames)
        except FalError as exc:
            log.warning("niveau 3, plan %d non soumis : %s", i, exc)

    shots2, files2, cost2 = level2_assets(fal, base, workdir)
    total += cost2
    n2 = sum(1 for s in shots2 if s.get("cutout"))
    v2 = renderer.render_composition("LevelReel", _level_props(shots2, "NIVEAU 2 · 2,5D"), files2,
                                     workdir / "niveau2.mp4", workdir, "n2")
    per2 = klein.price * 2
    client.send_video(chat_id, v2, f"🅱️ NIVEAU 2 — personnage détouré animé ({n2}/{len(shots2)} plans détourés)\n"
                                   f"≈ {per2:.3f} $ par plan · ≈ {per2 * 14:.2f} $ pour une partie de 14 plans")

    spent_before = getattr(fal, "spent", 0.0)
    clips = fal.poll_videos(jobs, workdir) if jobs else {}
    clip_cost = getattr(fal, "spent", 0.0) - spent_before
    total += clip_cost
    shots3, files3 = [], {}
    for i, img in enumerate(base.images):
        name = f"img{i}{img.suffix}"
        shot, files3[name] = {"image": name}, img
        if str(i) in clips:
            shot["video"], files3[f"clip{i}.mp4"] = f"clip{i}.mp4", clips[str(i)]
        shots3.append(shot)
    if not clips:
        client.send_message(chat_id, "⚠️ Niveau 3 : aucune animation IA n'a abouti.")
        return total
    v3 = renderer.render_composition("LevelReel", _level_props(shots3, "NIVEAU 3 · ANIMATION IA"), files3,
                                     workdir / "niveau3.mp4", workdir, "n3")
    per_clip = clip_cost / max(1, len(clips))
    client.send_video(chat_id, v3, f"🅲 NIVEAU 3 — chaque plan animé par IA (LTX-2.3, {len(clips)}/{len(shots3)} plans)\n"
                                   f"≈ {klein.price + per_clip:.3f} $ par plan · ≈ {(klein.price + per_clip) * 14:.2f} $ "
                                   f"pour une partie de 14 plans\n"
                                   f"Mixte (niveau 2 + 3 plans forts en IA) ≈ {per2 * 14 + per_clip * 3:.2f} $ par partie")
    return total
