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
from .fal import FalError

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
            path, _url = fal.run(c.model, body_for(c, scene, ref), out, price=c.price)
            return path, None
        except FalError as exc:
            return None, str(exc)

    with ThreadPoolExecutor(max_workers=4) as pool:
        res = list(pool.map(one, enumerate(SHOTS)))
    return Result(c, [p for p, _ in res if p], time.monotonic() - t, [e for _, e in res if e])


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
