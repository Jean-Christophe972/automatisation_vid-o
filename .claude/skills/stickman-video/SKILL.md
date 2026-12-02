---
name: stickman-video
description: Produit un Short vertical « Et si demain… » (1080x1920, 30 fps) avec le personnage universel encré dans un décor en plans 3D, voix ElevenLabs, lèvres synchronisées et sous-titres mot par mot, en écrivant uniquement un scenario.json. À utiliser quand l'utilisateur demande une vidéo, une scène ou une partie d'histoire pour le compte A.
---

# stickman-video

Le moteur (apps/stickman3d) est écrit une fois pour toutes. Pour une vidéo, on écrit UN fichier
`apps/stickman3d/scenarios/<id>.json` et on lance une commande. Pas de code, pas de dessin.

Exemples complets : `scenarios/proto.json` (marche, demi-tour, surprise, pointé, dolly lent) et
`scenarios/test_carte.json` (coupes, plans serrés, punch-zoom, flash, saut, marche vers la gauche, bras croisés).
Schéma : `packages/schemas/stickman_scenario.schema.json`.

## Déroulé

1. Découper le script en scènes de 2 à 5 s. Partie 1 : hook « Et si demain… ? » dans les 2 premières secondes.
2. Écrire le scénario :
   - `voices` : une entrée par réplique (`id`, `text` exact, `at` en s). Jamais de consigne de style dans le texte.
   - `character` : position de départ `x` (m), pose, expression, `facing`.
   - `actions` : minutées en secondes ou sur un mot : `"at": { "word": "touches" }` (option `voice`, `nth`, `offset`).
   - `camera` : des cadrages successifs ; la caméra va en douceur d'un cadrage au suivant, ou coupe (`"ease": "cut"`).
   - `effects` : `punch` (zoom sec sur un mot fort), `flash`, `shake`.
3. Fabriquer : depuis `apps/stickman3d`, hors sandbox, Node 24 arm64 :
   `node scripts/make.mjs scenarios/<id>.json [--frames 1.2,3.4,…]`
   Ce script génère les voix manquantes (ElevenLabs avec horodatage), vérifie le scénario (erreurs claires en
   français, avant tout rendu), rend `renders/stickman3d/<id>.mp4` et extrait des images clés dans
   `renders/stickman3d/<id>/`.
4. Regarder au moins 5 images clés (dont chaque coupe et chaque moment fort), corriger le JSON, recommencer.
   Ne livrer qu'ensuite.

## Bibliothèque (n'utiliser que celle-ci)

Les listes exactes font foi dans le code : `src/engine/character/presets.ts` (POSES, EXPRESSIONS),
`src/engine/character/cast.ts` (personnages), `src/scenario/decors.ts` (décors, points, lumière, figurants).

| Élément | Valeurs |
|---|---|
| decor (+ `time`) | `street` (day, night, rain), `salon`, `chambre`, `openspace`, `banque`, `tabac`, `luxe` (magasin), `penthouse` (appartement de luxe), `plage` (night = coucher de soleil), `boite` (night = fête), `cafe` (terrasse) — tous en day et night |
| points (`spot`) | communs : `horsChampGauche`, `gauche`, `centre`, `droite`, `horsChampDroite` ; salon : `canape` (pose `assisFace`) ; chambre : `lit` (pose `dormir`) ; open space : `machineCafe` ; banque : `file`, `guichet`, `coffre` ; tabac : `comptoir` ; luxe : `vitrine`, `miroir` ; penthouse : `canape`, `baie` ; plage : `serviette`, `parasol` ; café : `chaiseGauche` (pose `assisTable`) et `chaiseDroite` (pose `assisTable`, `mirror: true`) |
| pose | debout, attente, marche (action walk), pointe, brasCroises, surpris, assisFace, assis, allonge, dormir, courir, sautJoie, danser, tomberGenoux, panique, haussement, reflexion, telephoneOreille, regarderTelephone, compterBillets, applaudir, pouce, signeMain, cacherVisage, effondre, victoire ; `mirror: true` pour l'inverser |
| expression | neutre, joie, surprise, colere, malice, sourireEnCoin, sceptique, triste, pleurs, peur, degout, amoureux, chocExtreme, fatigue, gene, fierte, larmesDeJoie, dort |
| outfit (personnage joué) | `base` (héros) ou un personnage : crush, ami, patron, parent, guichetier, riche, agent, figurant1-3 ; tenues du héros : casquette, lunettes, bureau |
| actions | `walk {to: x ou spot}`, `turn`, `pose`, `expression`, `react {surprise/jump/flinch}`, `jab`, `blink`, `look`, `outfit`, `hold {hand: left/right, item}`, `wear {item}` ; chaque action peut viser un personnage avec `who` |
| objets (`hold`) | phone, bills, card, ticket, keys, glass, coffee, suitcase, bag (null = main vide) |
| accessoires (`wear`) | couronne, lunettesSoleil, lunettes, casquette, cravate, costume (null = tout retirer) |
| plusieurs personnages | `others: [{ id, outfit: "ami", spot, pose, expression, facing }]` ; voix : `who` (et `voice` pour une autre voix ElevenLabs) ; caméra : `who` et `with` (plan à deux) |
| camera.framing | `wide`, `medium`, `close`, `face` ; `offsetX` pour varier l'angle ; `ease: cut` pour couper |
| effects | `punch`, `flash`, `shake`, `money` (pluie de billets), `confetti`, `sparks` (étincelles de choc), `thought {item: argent/coeur/question/idee}`, `speedlines`, `symbol {item: exclamation/question/coeur/colere/idee}` ; `who` pour les effets posés sur une tête |

Automatique, ne pas l'écrire : lèvres sur la voix, sous-titres, clignements, respiration, regard dans le sens de la marche,
lumière du décor sur le personnage (côté, teintes, ombre au sol), figurants du décor (collègues, guichetier, agent),
masquage des plans trop proches de la caméra. Voix par défaut : Hugo (ElevenLabs), réglée dans scripts/voice.mjs.

Exemple complet à deux personnages avec objets et effets : `scenarios/demo_ticket.json`.
Rendu : ajouter `--crf=26` si le disque est juste (vidéo ~10× plus légère, qualité suffisante pour TikTok).
Décor voiture mis de côté (à refaire plus tard) : ne pas l'utiliser.
Histoire en plusieurs scènes : un dossier `stories/<id>/` avec un scenario.json par scène et un `story.json`
(`parts`, et `music: { src: "music/ascenseur.m4a", volume: 0.06 }`) ; `node scripts/make_story.mjs stories/<id>/story.json`.
Chaque partie doit durer 61 à 90 s. Narrateur : `who: "narrateur"` (aucune bouche ne bouge) ; répliques enchaînées :
`after: "<id réplique>"` ; `duration: "auto"` ; `endText: "Partie 2 →"` sur la dernière scène de la partie 1.
Musique de fond : `public/music/ascenseur.m4a`, composée en code (libre de droits), très basse (~23 dB sous la voix).
Pour un plan à deux (café, dialogue) : `camera: { framing: "medium", with: "<id>" }`. Si un élément manque, l'ajouter au moteur (une fois, réutilisable), le montrer sur
une planche, le faire valider, puis seulement l'utiliser.

## Règles de mise en scène

- Varier le cadrage toutes les 2 à 3 s ; jamais de plan fixe de plus de 4 s (le validateur prévient).
- Une coupe (`cut`) sur un changement d'idée ; un mouvement doux pour accompagner ; un `punch` sur le mot fort.
- Geste en ressort (`spring: true`) sur le mot important ; `react` pour les surprises (anticipation intégrée).
- Pointer « vers le spectateur » : `pointe` + regard caméra (le raccourci de face ne se lit pas en 2D).
- Entrer ou sortir par les côtés : `x` à ±2,1 en plan large.

## Interdit

- Écrire du code ou du dessin pour une vidéo, créer un autre personnage, utiliser de l'IA image ou vidéo pour le
  personnage ou les décors.
- Publier sans validation humaine ; mettre un secret ailleurs que dans `.env`.
