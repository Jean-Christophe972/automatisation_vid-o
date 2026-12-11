"""Raccourcis pour écrire les histoires de la file au format exact du moteur.

Chaque fichier stories/src/NNN_<id>.py décrit une histoire et l'écrit dans stories/queue/NNN-<id>.json :
    python3 stories/src/002_pensees.py
puis on vérifie (et on complète les champs mécaniques) avec :
    node apps/stickman3d/scripts/queue.mjs check
Le fichier de stories/queue/ est celui que lit le rendu ; ces sources servent seulement à l'écrire.
"""
import json, os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
MUSIC = {"src": "music/ascenseur.m4a", "volume": 0.06}
END = "Partie 2 sur mon compte →"


def W(word, nth=None, offset=None):
    """temps calé sur un mot d'une réplique de la scène"""
    d = {"word": word}
    if nth: d["nth"] = nth
    if offset is not None: d["offset"] = offset
    return d


def V(id, text, who="narrateur", after=None, gap=None, at=None):
    """réplique : narrateur (défaut), main (le héros) ou l'id d'un personnage de others"""
    d = {"id": id, "who": who, "text": text}
    if at is not None: d["at"] = at
    if after: d["after"] = after; d["at"] = 0
    if gap is not None: d["gap"] = gap
    return d


def A(at, do, who=None, **kw):
    d = {"at": at, "do": do, **kw}
    if who: d["who"] = who
    return d


def P(at, pose, who=None, spring=True, **kw):
    return A(at, "pose", who, pose=pose, spring=True, **kw) if spring else A(at, "pose", who, pose=pose, **kw)


def E(at, expression, who=None, dur=0.15):
    return A(at, "expression", who, expression=expression, dur=dur)


def C(at, framing, ease="cut", **kw):
    """plan de caméra ; « with » s'écrit with_ ici"""
    if "with_" in kw: kw["with"] = kw.pop("with_")
    d = {"at": at, "framing": framing, **kw}
    if at != 0: d["ease"] = ease
    return d


def F(at, type, **kw):
    return {"at": at, "type": type, **kw}


def O(id, outfit, spot, pose="debout", expression="neutre", facing=None, mirror=None):
    d = {"id": id, "outfit": outfit, "spot": spot, "pose": pose, "expression": expression}
    if facing: d["facing"] = facing
    if mirror: d["mirror"] = True
    return d


def H(spot, pose="debout", expression="neutre", **kw):
    """position de départ du héros"""
    return {"spot": spot, "pose": pose, "expression": expression, **kw}


def S(id, decor, time, character, voices, actions, camera, effects=(), others=(), tail=0.4, **kw):
    """une scène ; hook=True pour l'accroche (1re scène de la partie 1)"""
    sc = {"id": id, "decor": decor, "time": time, "duration": "auto", "tail": tail, "voices": voices,
          "character": character, "actions": actions, "camera": camera}
    if others: sc["others"] = list(others)
    if effects: sc["effects"] = list(effects)
    sc.update(kw)
    return sc


def save(num, id, title, caption, p1, p2, hooks=None, cover=None):
    """hooks : variantes d'accroche {"B": scène, "C": scène} ; la 1re scène de p1 est l'accroche A"""
    oral = lambda scenes: " ".join(v["text"] for s in scenes for v in s["voices"])
    story = {"id": id, "title": title, "caption": caption, "music": MUSIC,
             "histoire": {"partie1": oral(p1), "partie2": oral(p2)},
             "parts": {"1": {"scenes": p1}, "2": {"scenes": p2}}}
    if hooks: story["hooks"] = hooks
    if cover: story["cover"] = cover  # {"1": {"scene": "p1_08", "at": W("mot")}, "2": {...}} : image de couverture
    path = os.path.join(ROOT, "stories/queue", f"{num:03d}-{id}.json")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        f.write(json.dumps(story, ensure_ascii=False, indent=1) + "\n")
    print(os.path.relpath(path, ROOT))
