# File d'histoires « Et si demain… »

Les histoires sont écrites à l'avance (par Claude, en local, avec l'abonnement), poussées sur GitHub,
puis rendues une par une. Le rendu n'appelle aucun LLM et ne demande pas de clé Anthropic.

```
stories/
  queue/   NNN-<id>.json   histoires prêtes à rendre, dans l'ordre des numéros
  done/    NNN-<id>.json   histoires déjà rendues (déplacées lors du lot suivant)
  src/     NNN_<id>.py     sources d'écriture (raccourcis de author.py) ; elles produisent queue/NNN-<id>.json
```

## Format d'un fichier de la file

```jsonc
{
  "id": "carte-illimitee",                       // minuscules, chiffres, tirets ; le nom du fichier finit par l'id
  "title": "Et si demain… ta carte bancaire était illimitée ?",
  "caption": "… Et toi, tu l'aurais prise ? #etsidemain …",   // texte de publication (avec une question)
  "music": { "src": "music/ascenseur.m4a", "volume": 0.06 },   // fichier de apps/stickman3d/public/
  "histoire": { "partie1": "texte oral complet", "partie2": "…" },
  "parts": {
    "1": { "scenes": [ /* scénarios du moteur, format apps/stickman3d/src/scenario/types.ts */ ] },
    "2": { "scenes": [ … ] }
  }
}
```

Chaque scène est exactement un `scenario.json` du moteur stickman3d (décor, voix, actions, caméra, effets).
Seuls la bibliothèque existante (décors, poses, expressions, personnages, objets) et les voix validées sont utilisés.

## Commandes (depuis apps/stickman3d, Node 24)

| Commande | Effet |
|---|---|
| `node scripts/queue.mjs check` | vérifie toute la file sans rien dépenser : validateur du moteur, structure de l'histoire, durée estimée 65-85 s par partie ; complète les champs mécaniques (voix, ids, durée auto) |
| `node scripts/queue.mjs next` | chemin de la prochaine histoire à rendre |
| `node scripts/queue.mjs make [fichier]` | voix ElevenLabs + rendu + assemblage → `renders/stickman3d/<id>_partie1.mp4` et `_partie2.mp4` |
| `node scripts/queue.mjs mark <id>` | note l'histoire comme rendue (fichier `QUEUE_STATE`) |
| `node scripts/queue.mjs export <id>` | dossier « prêt à poster » `renders/a_poster/NNN-<id>/` : `partie1.mp4`, `partie2.mp4` et `legende_partieN.txt` (titre, légende, hashtags) |
| `node scripts/queue.mjs archive` | déplace vers `done/` les histoires notées comme rendues |

## Source des histoires : `STORY_SOURCE`

- `queue` (défaut) : on lit `stories/queue/`. Aucun appel à un LLM.
- `api` : `queue.mjs next` fait d'abord écrire une histoire par l'API Claude (`scripts/gen_story.mjs`,
  clé `ANTHROPIC_API_KEY`), qui la dépose dans la file au même format. Le reste de la chaîne ne change pas.

## Écrire un nouveau lot

1. Un fichier `src/NNN_<id>.py` par histoire (voir les exemples), puis `python3 stories/src/NNN_<id>.py`.
2. `node scripts/queue.mjs check` jusqu'à « prête(s) ».
3. Commit + push.
