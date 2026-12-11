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
| `node scripts/queue.mjs export <id>` | dossier « prêt à poster » `renders/a_poster/NNN-<id>/` : vidéos (`partie1_hookA/B/C.mp4` s'il y a un test d'accroches), `partieN_couverture.png`, `legende_partieN.txt` (titre, légende, hashtags) |
| `node scripts/queue.mjs archive` | déplace vers `done/` les histoires notées comme rendues |

## Règles de format (vérifiées par `check`)

- 45 à 60 s par partie (estimation 46-59 s), un nouveau plan au moins toutes les 3 s.
- Partie 1 : 1re scène `"hook": true`. La 1re réplique (3 à 5 s) jette direct dans l'enjeu ; sous-titres normaux
  (quelques mots à la fois) dès la 1re image, voix au profil « hook » (plus énergique), whoosh à 0 s et impact sur le 1er `punch` (ajoutés automatiquement),
  caméra en mouvement dès la 1re image. Fin : `endText` « Partie 2 sur mon compte → ».
- Partie 2 : rappel ≤ 5 s, question au public à la fin.
- Test d'accroches : champ `hooks` `{ "B": scène, "C": scène }` (la 1re scène de la partie 1 est l'accroche A) →
  `<id>_partie1_hookA.mp4`, `_hookB`, `_hookC` ; seule la 1re scène est rendue 3 fois.
- Couverture : champ `cover` `{ "1": { "scene": "p1_08", "at": { "word": "fait", "offset": 0.5 } }, "2": … }`
  (sinon : la 1re scène avec un zoom sec). Composition Remotion `Cover`.
- Voix : réglages ElevenLabs dans `config/voice.json` (profils `normal` et `hook`) ; un changement régénère les voix concernées.
- Photo de profil : composition `Avatar` (`renders/a_poster/profil/`).

## Source des histoires : `STORY_SOURCE`

- `queue` (défaut) : on lit `stories/queue/`. Aucun appel à un LLM.
- `api` : `queue.mjs next` fait d'abord écrire une histoire par l'API Claude (`scripts/gen_story.mjs`,
  clé `ANTHROPIC_API_KEY`), qui la dépose dans la file au même format. Le reste de la chaîne ne change pas.

## Le héros : Kévin

Kévin, un stickman ordinaire un peu fauché. Manie : il se mord la lèvre et dit « tranquille » juste avant que tout dérape.
Dans chaque histoire, quand le rêve commence, il dit (who « main ») : « Tranquille. Qu'est-ce qui pourrait mal tourner ? »
Le narrateur peut l'appeler Kévin ; l'accroche reste adressée au spectateur (« Et si demain… tu… »).

## Écrire un nouveau lot

1. Un fichier `src/NNN_<id>.py` par histoire (voir les exemples), puis `python3 stories/src/NNN_<id>.py`.
2. `node scripts/queue.mjs check` jusqu'à « prête(s) ».
3. Commit + push.
