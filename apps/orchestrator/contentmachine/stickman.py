"""v0.6 : histoire « Et si demain… » en 2 parties, rendue par Remotion (style A, mascotte articulée).

Remplace les images et l'animation IA de la v0.5 (cartoon.py) : seule la voix reste payante.
Pour chaque partie :
1. découpage du texte en plans mot pour mot, avec pose, expression, décor, bulle (LLM, repli heuristique) ;
2. voix d'un seul bloc, débit ajusté pour 61-90 s, volume normalisé ;
3. coupes calées sur les pauses de la voix, minutage des mots pour les sous-titres ;
4. JSON validé par packages/schemas/story_part.json, rendu par la composition Remotion « StoryPart » ;
5. contrôle qualité profil « story ».
"""
from __future__ import annotations

import argparse
import json
import logging
import os
import re
import shutil
import subprocess
from functools import lru_cache
from pathlib import Path

import jsonschema

from . import config
from .cartoon import PartResult, StoryParts, _slug, silences, time_shots, voice_part
from .pipeline import TARGET_MIN_S, StoryTooShort
from .qa import run_qa
from .render import time_words, wav_duration
from .story2 import MAX_SCENES, MIN_SCENES, StoryError, clean_oral, norm, write_story

log = logging.getLogger(__name__)

END_HOLD_S = 1.2
BUBBLE_MAX = 28
ROOT = Path(__file__).resolve().parents[3]          # racine du repo (en local comme dans l'image Docker)


# --- schéma partagé avec Remotion -----------------------------------------------------------------

def schema_path() -> Path:
    return Path(config.get("STORY_PART_SCHEMA_PATH") or ROOT / "packages" / "schemas" / "story_part.json")


@lru_cache(maxsize=1)
def schema() -> dict:
    return json.loads(schema_path().read_text(encoding="utf-8"))


def allowed(kind: str) -> list[str]:
    """Poses, expressions ou décors autorisés (kind = pose | expression | decor)."""
    return list(schema()["$defs"][kind]["enum"])


def validate_props(props: dict) -> None:
    jsonschema.validate(props, schema())


# --- découpage en plans -----------------------------------------------------------------------------

PLAN_PROMPT = """Tu es réalisateur de dessins animés. Découpe ce texte de voix off en plans pour une vidéo \
verticale où un stickman (le héros, « toi ») joue la scène.

TEXTE (partie {part}) :
\"\"\"{text}\"\"\"

PERSONNAGES SECONDAIRES POSSIBLES : {characters}

RÈGLES :
- Découpe le texte en {min_scenes} à {max_scenes} plans consécutifs. Chaque plan = une ou deux phrases \
(6 à 16 mots). Le champ "text" reprend le texte MOT POUR MOT : mis bout à bout, les plans redonnent \
exactement le texte, sans rien ajouter, retirer ni reformuler.
- "decor" : le lieu, parmi {decors}. Garde le même décor tant que l'action ne change pas de lieu.
- "pose" : ce que fait le héros, parmi {poses}.
- "expression" : son visage, parmi {expressions}. Varie les émotions, exagère comme dans un cartoon.
- "bubble" (facultatif, 1 plan sur 3 au plus) : une réplique très courte du héros, {bubble_max} caractères \
maximum, en majuscules (ex. « QUOI ?! », « JE SUIS RICHE ! »). Jamais une copie de la voix off.
- "camera" (facultatif) : "close" pour un moment fort (choc, révélation), sinon "wide".
- "other" (facultatif) : si un personnage secondaire est dans le plan, {{"expression": "…"}}.

Réponds UNIQUEMENT avec ce JSON :
{{"scenes": [{{"text": "…", "decor": "kitchen", "pose": "stand", "expression": "neutral"}}]}}"""


def _coerce(shot: dict, prev_decor: str) -> dict:
    """Garde un plan exploitable même si le LLM s'écarte des listes : valeurs inconnues remplacées."""
    poses, exprs, decors = allowed("pose"), allowed("expression"), allowed("decor")
    out = {
        "text": clean_oral(str(shot.get("text", ""))),
        "decor": shot.get("decor") if shot.get("decor") in decors else prev_decor,
        "pose": shot.get("pose") if shot.get("pose") in poses else "stand",
        "expression": shot.get("expression") if shot.get("expression") in exprs else "neutral",
    }
    bubble = shot.get("bubble")
    if isinstance(bubble, str) and bubble.strip():
        b = re.sub(r"\s+", " ", bubble).strip()
        if len(b) <= BUBBLE_MAX:
            out["bubble"] = b
    if shot.get("camera") in ("wide", "close"):
        out["camera"] = shot["camera"]
    other = shot.get("other")
    if isinstance(other, dict) and other.get("expression") in exprs:
        out["other"] = {"expression": other["expression"]}
        if other.get("pose") in poses:
            out["other"]["pose"] = other["pose"]
    return out


def check_plan(scenes, text: str) -> list[str]:
    if not isinstance(scenes, list) or not scenes:
        return ["aucun plan"]
    errs = [f"plan {i} sans texte" for i, s in enumerate(scenes, 1)
            if not isinstance(s, dict) or not isinstance(s.get("text"), str) or not s["text"].strip()]
    if errs:
        return errs
    if not MIN_SCENES <= len(scenes) <= MAX_SCENES:
        errs.append(f"{len(scenes)} plans, il en faut entre {MIN_SCENES} et {MAX_SCENES}")
    joined, ref = norm(" ".join(s["text"] for s in scenes)), norm(text)
    if joined != ref:
        a, b = joined.split(), ref.split()
        k = next((i for i, (x, y) in enumerate(zip(a, b)) if x != y), min(len(a), len(b)))
        errs.append("les plans ne redonnent pas le texte mot pour mot (écart vers : « "
                    + " ".join(b[max(0, k - 3):k + 5]) + " »)")
    return errs


# Repli sans LLM : découpage par phrases et indices simples tirés du texte.
_DECOR_HINTS = [
    ("bank", r"banque|banquier|compte|virement|distributeur"),
    ("office", r"bureau|patron|boss|travail|collègue|réunion"),
    ("kitchen", r"cuisine|frigo|petit-déj|café|repas|manger"),
    ("bedroom", r"chambre|lit\b|réveil|dormir|matin"),
    ("beach", r"plage|vacances|mer\b|soleil|île"),
    ("street", r"rue|dehors|ville|marcher|courir|voiture|magasin"),
]
_MOOD_HINTS = [
    ("shock", "shocked", r"\?!|!\?|choc|incroyable|impossible|soudain|aussitôt"),
    ("joy", "euphoric", r"riche|million|gagn|génial|rêve|parfait|euros"),
    ("worried", "worried", r"problème|peur|panique|bizarre|dérap|pire|catastrophe"),
    ("sad", "sad", r"triste|seul|perdu|plus personne"),
    ("think", "curious", r"\?|pourquoi|comment|ignorais"),
]


def auto_plan(text: str) -> list[dict]:
    sentences = [s.strip() for s in re.findall(r"[^.!?…]+(?:[.!?…]+|$)", text) if s.strip()]
    chunks, cur = [], ""
    for s in sentences:
        cur = f"{cur} {s}".strip()
        if len(cur.split()) >= 9:
            chunks.append(cur)
            cur = ""
    if cur:
        if chunks:
            chunks[-1] += " " + cur
        else:
            chunks.append(cur)
    while len(chunks) > MAX_SCENES:                    # fusionne les plus courts voisins
        i = min(range(len(chunks) - 1), key=lambda k: len(chunks[k]) + len(chunks[k + 1]))
        chunks[i:i + 2] = [chunks[i] + " " + chunks[i + 1]]
    decor, plan = "bedroom", []
    for i, c in enumerate(chunks):
        low = c.lower()
        decor = next((d for d, pat in _DECOR_HINTS if re.search(pat, low)), decor)
        pose, expr = next(((p, e) for p, e, pat in _MOOD_HINTS if re.search(pat, low)), ("stand", "neutral"))
        if pose == "stand" and i % 3 == 1:
            pose = "walk"
        plan.append({"text": c, "decor": decor, "pose": pose, "expression": expr,
                     **({"camera": "close"} if pose == "shock" else {})})
    return plan


def plan_shots(llm, story: dict, part: int, attempts: int = 3) -> list[dict]:
    text = story[f"part{part}"]
    chars = ", ".join(c["name"] for c in story.get("characters", [])) or "aucun"
    prompt = PLAN_PROMPT.format(part=part, text=text, characters=chars, min_scenes=MIN_SCENES,
                                max_scenes=MAX_SCENES, decors=", ".join(allowed("decor")),
                                poses=", ".join(allowed("pose")), expressions=", ".join(allowed("expression")),
                                bubble_max=BUBBLE_MAX)
    errors: list[str] = []
    for _ in range(attempts):
        p = prompt if not errors else prompt + "\n\nTA RÉPONSE PRÉCÉDENTE ÉTAIT REFUSÉE : " + "; ".join(errors)
        try:
            data = llm.generate_json(p)
        except Exception as exc:                        # panne du LLM : on passe au repli
            log.warning("découpage partie %d : LLM indisponible (%s)", part, exc)
            break
        scenes = data.get("scenes") if isinstance(data, dict) else None
        if isinstance(scenes, list):
            decor, fixed = "bedroom", []
            for s in scenes:
                if isinstance(s, dict):
                    s = _coerce(s, decor)
                    decor = s["decor"]
                fixed.append(s)
            scenes = fixed
        errors = check_plan(scenes, text)
        if not errors:
            return scenes
    log.warning("découpage partie %d : repli heuristique (%s)", part, "; ".join(errors) or "LLM en panne")
    return auto_plan(text)


# --- voix, minutage, données pour Remotion ---------------------------------------------------------

def normalize_voice(wav: Path, out: Path) -> Path:
    """Volume TikTok (-14 LUFS), WAV 48 kHz mono : la vidéo garde exactement ce son."""
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
                    "-ac", "1", "-ar", "48000", "-c:a", "pcm_s16le", str(out)], check=True, timeout=300)
    return out


_PUNCT = re.compile(r"^[?!:;»…,.]+$")


def shot_words(plan: list[dict], bounds: list[tuple[float, float]]) -> list[dict]:
    """Minutage des mots pour les sous-titres. La ponctuation isolée (« ? » à la française) est collée
    au mot précédent par une espace insécable, pour ne jamais s'afficher seule."""
    words: list[dict] = []
    for s, (a, b) in zip(plan, bounds):
        for w in time_words(s["text"], max(0.3, b - a - 0.1)):
            if _PUNCT.match(w.text) and words:
                words[-1]["text"] += "\u00a0" + w.text
                words[-1]["end"] = round(w.end + a, 3)
                continue
            words.append({"text": w.text, "start": round(w.start + a, 3), "end": round(w.end + a, 3)})
    return words


def build_props(story: dict, part: int, plan: list[dict], bounds: list[tuple[float, float]], voice_s: float,
                audio_name: str, parts_total: int = 2) -> dict:
    duration = round(voice_s + END_HOLD_S, 3)
    shots = []
    for i, (s, (a, b)) in enumerate(zip(plan, bounds)):
        end = duration if i == len(plan) - 1 else b
        shots.append({**s, "start": round(a, 3), "end": round(end, 3)})
    props = {"part": part, "parts_total": parts_total, "title": story["title"][:100], "hook": story["hook"][:120],
             "audio": audio_name, "duration_s": duration, "shots": shots, "words": shot_words(plan, bounds)}
    validate_props(props)
    return props


# --- rendu Remotion -----------------------------------------------------------------------------

class RenderError(RuntimeError):
    pass


class RemotionRenderer:
    """Lance `remotion render` sur la composition StoryPart avec un JSON de props et la voix."""

    def __init__(self, stories_dir: Path | None = None, entry: str | None = None, timeout_s: int = 1800):
        self.dir = Path(stories_dir or config.get("REMOTION_DIR") or ROOT / "apps" / "stories")
        # REMOTION_ENTRY : un bundle préparé à la construction de l'image (plus rapide) ou src/index.ts.
        self.entry = entry or config.get("REMOTION_ENTRY") or "src/index.ts"
        self.timeout_s = timeout_s

    def remotion_cmd(self) -> list[str]:
        """Le binaire `remotion` installé (projet ou racine du monorepo), sinon `npx remotion`."""
        explicit = config.get("REMOTION_BIN")
        if explicit:
            return [explicit]
        for base in (self.dir, self.dir.parent.parent):
            b = base / "node_modules" / ".bin" / "remotion"
            if b.is_file():
                return [str(b)]
        return [shutil.which("npx") or "npx", "remotion"]

    def render(self, props: dict, audio: Path, out: Path, workdir: Path) -> Path:
        return self.render_composition("StoryPart", props, {props["audio"]: audio}, out, workdir, f"p{props['part']}")

    def render_composition(self, composition: str, props: dict, files: dict[str, Path], out: Path,
                           workdir: Path, tag: str) -> Path:
        """Rend une composition avec ses props ; `files` = fichiers mis dans le dossier public (nom -> source)."""
        public = workdir / f"public_{tag}"
        public.mkdir(parents=True, exist_ok=True)
        for name, src in files.items():
            shutil.copy(src, public / name)
        props_file = workdir / f"props_{tag}.json"
        props_file.write_text(json.dumps(props, ensure_ascii=False), encoding="utf-8")
        cmd = [*self.remotion_cmd(), "render", self.entry, composition, str(out.resolve()),
               f"--props={props_file.resolve()}", f"--public-dir={public.resolve()}", "--log=error"]
        conc = config.get("REMOTION_CONCURRENCY")
        if conc:
            cmd.append(f"--concurrency={conc}")
        res = subprocess.run(cmd, cwd=self.dir, capture_output=True, text=True, timeout=self.timeout_s,
                             env={**os.environ})
        if res.returncode != 0 or not out.is_file():
            raise RenderError(f"rendu Remotion en échec : {(res.stderr or res.stdout).strip()[-600:]}")
        return out


# --- orchestration --------------------------------------------------------------------------------

def make_two_parts(llm, voice, subject: str | None = None, avoid: list[str] | None = None,
                   out_dir: Path | None = None, story: dict | None = None,
                   plans: dict[int, list[dict]] | None = None, renderer=None) -> StoryParts:
    out_dir = Path(out_dir or "/tmp/cm-stickman")
    out_dir.mkdir(parents=True, exist_ok=True)
    renderer = renderer or RemotionRenderer()
    story = story or write_story(llm, subject, avoid)
    log.info("histoire : %s", story["title"])
    result = StoryParts(story=story)
    # Les deux voix d'abord : si l'une est hors durée, on réécrit avant d'avoir perdu du temps de rendu.
    voiced = []
    for part in (1, 2):
        wav, tempo = voice_part(story[f"part{part}"], voice, out_dir, part)
        wav = normalize_voice(wav, out_dir / f"voix_p{part}_norm.wav")
        total = wav_duration(wav)
        if total < TARGET_MIN_S - 0.3:
            raise StoryTooShort(f"partie {part} : voix de {total:.0f} s même ralentie, il faut au moins "
                                f"{TARGET_MIN_S:.0f} s")
        voiced.append((part, wav, tempo, total))
    for part, wav, tempo, total in voiced:
        plan = (plans or {}).get(part) or plan_shots(llm, story, part)
        bounds = time_shots([s["text"] for s in plan], total, silences(wav))
        props = build_props(story, part, plan, bounds, total, f"voix_p{part}.wav")
        video = renderer.render(props, wav, out_dir / f"{_slug(story['title'])}_p{part}.mp4", out_dir)
        report = run_qa(video, "story")
        log.info("partie %d : %s", part, report.summary())
        result.parts.append(PartResult(part, video, report, tempo, len(plan), 0, total))
    return result


# --- essai local : python -m contentmachine.stickman --story fixture.json --out dossier ----------------

class ToneVoice:
    """Voix factice (son continu, ~2,6 mots/s), sans réseau, avec les seuls filtres ffmpeg de base."""

    def speak(self, text: str, out_wav: Path) -> Path:
        seconds = max(1.0, len(text.split()) / 2.6)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i",
                        f"sine=frequency=180:sample_rate=48000:duration={seconds:.2f}", "-af", "volume=0.3",
                        "-ac", "1", "-ar", "48000", "-c:a", "pcm_s16le", str(out_wav)], check=True, timeout=60)
        return out_wav


class OfflineLLM:
    """Pas de LLM : force le découpage heuristique."""

    def generate_json(self, prompt: str):
        raise StoryError(["LLM hors ligne"])


def main() -> None:
    ap = argparse.ArgumentParser(description="Rend une histoire en 2 parties avec Remotion (essai local).")
    ap.add_argument("--story", type=Path, required=True, help="JSON d'histoire (title, hook, part1, part2…)")
    ap.add_argument("--out", type=Path, default=Path("renders/stickman"))
    ap.add_argument("--real", action="store_true", help="vrai LLM et vraie voix (clés dans l'environnement)")
    args = ap.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    story = json.loads(args.story.read_text(encoding="utf-8"))
    if args.real:
        from .elevenlabs import ElevenLabsVoice, enabled as eleven_enabled
        from .gemini import GeminiClient
        llm = GeminiClient()
        voice = ElevenLabsVoice(fallback=llm) if eleven_enabled() else llm
    else:
        llm, voice = OfflineLLM(), ToneVoice()
    res = make_two_parts(llm, voice, story=story, out_dir=args.out)
    for p in res.parts:
        print(f"partie {p.part} : {p.video} · {p.qa.summary()} · {p.shots} plans · voix {p.voice_s:.1f} s")
    if not all(p.qa.passed for p in res.parts):
        raise SystemExit("contrôle qualité refusé")


if __name__ == "__main__":
    main()
