"""v0.7 : histoire en 2 parties illustrée par IA et animée en 2,5D (« niveau 2 », choisi le 01/12).

Pour chaque plan : une illustration FLUX.2 klein avec la mascotte en référence, une version du décor
sans personnage (même modèle) et les personnages détourés (BiRefNet). Remotion (composition
IllustratedPart) anime les personnages devant le décor, ajoute effets, voix, sous-titres, accroche et
cartons. Coût visé : ~0,02 $ par plan, ~0,3 $ par partie.
"""
from __future__ import annotations

import logging
import re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from .cartoon import PartResult, StoryParts, _slug, silences, time_shots, voice_part
from .compare import CANDIDATES, CUTOUT_MODEL, PLATE_PROMPT, ref_data_uri
from .fal import FalError
from .pipeline import TARGET_MIN_S, StoryTooShort
from .qa import run_qa
from .render import wav_duration
from .stickman import END_HOLD_S, RemotionRenderer, check_plan, normalize_voice, shot_words
from .story2 import MAX_SCENES, MIN_SCENES, StoryError, clean_oral, write_story

log = logging.getLogger(__name__)

MOTIONS = ["idle", "amazed", "jump", "shake", "tired", "walk", "talk"]
FX = ["none", "sparkles", "confetti", "speed", "zzz"]
KLEIN = CANDIDATES[0]

# Style volontairement épuré (retour du 01/12 : les décors très détaillés ne ressemblent pas aux réseaux).
STYLE = (
    "Simple clean 2D cartoon for a vertical TikTok story: flat bright colors, thick clean black outlines, "
    "minimal uncluttered background with only a few key objects, soft simple shading, strong readable "
    "silhouettes, expressive exaggerated pose and face, centered composition with the characters large in frame. "
    "MAIN CHARACTER: exactly the character from the reference image (a stick figure with a big round white head, "
    "a bright orange cap, big expressive cartoon eyes, thin black limbs and a small black t-shirt with an orange "
    "dot). Keep his design identical. No text, no letters, no logos, no watermark. "
)

PLAN_PROMPT = """Tu es réalisateur de dessins animés. Découpe ce texte de voix off en plans pour une vidéo \
verticale illustrée où un stickman (le héros, « toi ») joue la scène.

TEXTE (partie {part}) :
\"\"\"{text}\"\"\"

PERSONNAGES SECONDAIRES : {characters}

RÈGLES :
- Découpe le texte en {min_scenes} à {max_scenes} plans consécutifs. Chaque plan = une ou deux phrases \
(6 à 16 mots). Le champ "text" reprend le texte MOT POUR MOT : mis bout à bout, les plans redonnent \
exactement le texte, sans rien ajouter, retirer ni reformuler.
- "scene" : description EN ANGLAIS de l'illustration, une ou deux phrases : où on est, ce que fait \
« the main character », son expression, les autres personnages (décris leur apparence à chaque fois), les \
objets importants. L'image montre littéralement ce que dit le texte. Garde le même lieu tant que l'action \
ne change pas d'endroit.
- "motion" : le mouvement du héros, parmi {motions}.
- "fx" : un effet visuel, parmi {fx} (« none » la plupart du temps).

Réponds UNIQUEMENT avec ce JSON :
{{"scenes": [{{"text": "…", "scene": "…", "motion": "idle", "fx": "none"}}]}}"""


def _coerce(s: dict) -> dict:
    return {
        "text": clean_oral(str(s.get("text", ""))),
        "scene": re.sub(r"\s+", " ", str(s.get("scene") or "")).strip()[:600],
        "motion": s.get("motion") if s.get("motion") in MOTIONS else "idle",
        "fx": s.get("fx") if s.get("fx") in FX else "none",
    }


def auto_plan(text: str) -> list[dict]:
    """Repli sans LLM : découpage par phrases, l'illustration reprend le texte."""
    from .stickman import auto_plan as base
    moods = {"shock": "shake", "joy": "jump", "worried": "shake", "sad": "tired", "think": "talk", "walk": "walk"}
    return [{"text": s["text"], "scene": f"Cartoon illustration of this moment: {s['text']}",
             "motion": moods.get(s["pose"], "idle"), "fx": "sparkles" if s["pose"] == "joy" else "none"}
            for s in base(text)]


def plan_shots(llm, story: dict, part: int, attempts: int = 3) -> list[dict]:
    text = story[f"part{part}"]
    chars = "; ".join(f"{c['name']} = {c['look']}" for c in story.get("characters", [])) or "aucun"
    prompt = PLAN_PROMPT.format(part=part, text=text, characters=chars, min_scenes=MIN_SCENES,
                                max_scenes=MAX_SCENES, motions=", ".join(MOTIONS), fx=", ".join(FX))
    errors: list[str] = []
    for _ in range(attempts):
        p = prompt if not errors else prompt + "\n\nTA RÉPONSE PRÉCÉDENTE ÉTAIT REFUSÉE : " + "; ".join(errors)
        try:
            data = llm.generate_json(p)
        except Exception as exc:
            log.warning("découpage partie %d : LLM indisponible (%s)", part, exc)
            break
        scenes = data.get("scenes") if isinstance(data, dict) else None
        if isinstance(scenes, list):
            scenes = [_coerce(s) if isinstance(s, dict) else s for s in scenes]
        errors = check_plan(scenes, text)
        if not errors and any(not s["scene"] for s in scenes):
            errors = ["chaque plan doit avoir une « scene »"]
        if not errors:
            return scenes
    log.warning("découpage partie %d : repli heuristique (%s)", part, "; ".join(errors) or "LLM en panne")
    return auto_plan(text)


def illustrate(fal, plan: list[dict], story: dict, workdir: Path, part: int) -> tuple[list[dict], dict[str, Path]]:
    """Illustration + décor vidé + détourage pour chaque plan. Un plan sans image reprend celle du voisin."""
    ref = ref_data_uri()
    chars = " ".join(f"{c['name']}: {c['look']}." for c in story.get("characters", []))

    def one(i):
        s = plan[i]
        prompt = STYLE + (f"Other characters: {chars} " if chars else "") + "Scene: " + s["scene"]
        try:
            img, url = fal.run(KLEIN.model, {"prompt": prompt, "image_urls": [ref], "num_images": 1, **KLEIN.extra},
                               workdir / f"p{part}_img{i}.png", price=KLEIN.price)
        except FalError as exc:
            log.warning("partie %d plan %d : illustration impossible (%s)", part, i, exc)
            return None
        out = {"image": img}
        try:
            out["plate"], _ = fal.run(KLEIN.model, {"prompt": PLATE_PROMPT, "image_urls": [url], "num_images": 1,
                                                    **KLEIN.extra}, workdir / f"p{part}_plate{i}.png", price=KLEIN.price)
            out["cutout"], _ = fal.run(CUTOUT_MODEL, {"image_url": url, "output_format": "png",
                                                      "operating_resolution": "1024x1024"}, workdir / f"p{part}_cut{i}.png")
        except FalError as exc:
            log.warning("partie %d plan %d : 2,5D impossible, caméra seule (%s)", part, i, exc)
            out.pop("plate", None)
        return out

    with ThreadPoolExecutor(max_workers=6) as pool:
        res = list(pool.map(one, range(len(plan))))
    if not any(res):
        raise FalError("aucune illustration n'a pu être générée")
    for i, r in enumerate(res):
        if r is None:
            j = min((k for k in range(len(res)) if res[k]), key=lambda k: abs(k - i))
            res[i] = {"image": res[j]["image"]}
    shots, files = [], {}
    for i, (s, r) in enumerate(zip(plan, res)):
        shot = {"motion": s["motion"], "fx": s["fx"]}
        for key in ("image", "plate", "cutout"):
            if key in r:
                name = f"{key}{i}{r[key].suffix}"
                shot[key], files[name] = name, r[key]
        shots.append(shot)
    return shots, files


def build_props(story: dict, part: int, plan: list[dict], visuals: list[dict], bounds, voice_s: float,
                audio_name: str, parts_total: int = 2) -> dict:
    duration = round(voice_s + END_HOLD_S, 3)
    shots = []
    for i, (s, v, (a, b)) in enumerate(zip(plan, visuals, bounds)):
        shots.append({**v, "text": s["text"], "start": round(a, 3), "end": round(duration if i == len(plan) - 1 else b, 3)})
    return {"part": part, "parts_total": parts_total, "title": story["title"][:100], "hook": story["hook"][:120],
            "audio": audio_name, "duration_s": duration, "shots": shots, "words": shot_words(plan, bounds)}


def make_two_parts(llm, voice, fal, subject: str | None = None, avoid: list[str] | None = None,
                   out_dir: Path | None = None, story: dict | None = None,
                   plans: dict[int, list[dict]] | None = None, renderer=None) -> StoryParts:
    out_dir = Path(out_dir or "/tmp/cm-illustrated")
    out_dir.mkdir(parents=True, exist_ok=True)
    renderer = renderer or RemotionRenderer()
    story = story or write_story(llm, subject, avoid)
    log.info("histoire : %s", story["title"])
    voiced = []
    for part in (1, 2):                     # voix d'abord : une histoire hors durée est réécrite avant de payer les images
        wav, tempo = voice_part(story[f"part{part}"], voice, out_dir, part)
        wav = normalize_voice(wav, out_dir / f"voix_p{part}_norm.wav")
        total = wav_duration(wav)
        if total < TARGET_MIN_S - 0.3:
            raise StoryTooShort(f"partie {part} : voix de {total:.0f} s même ralentie")
        voiced.append((part, wav, tempo, total))
    result = StoryParts(story=story)
    spent0 = getattr(fal, "spent", 0.0)
    for part, wav, tempo, total in voiced:
        plan = (plans or {}).get(part) or plan_shots(llm, story, part)
        bounds = time_shots([s["text"] for s in plan], total, silences(wav))
        visuals, files = illustrate(fal, plan, story, out_dir, part)
        audio = f"voix_p{part}.wav"
        props = build_props(story, part, plan, visuals, bounds, total, audio)
        video = renderer.render_composition("IllustratedPart", props, {**files, audio: wav},
                                            out_dir / f"{_slug(story['title'])}_p{part}.mp4", out_dir, f"p{part}")
        report = run_qa(video, "story")
        log.info("partie %d : %s", part, report.summary())
        result.parts.append(PartResult(part, video, report, tempo, len(plan),
                                       sum(1 for v in visuals if "cutout" in v), total))
    result.cost_usd = getattr(fal, "spent", 0.0) - spent0
    return result


__all__ = ["make_two_parts", "plan_shots", "illustrate", "build_props", "StoryError"]
