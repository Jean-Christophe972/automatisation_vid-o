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

| Élément | Valeurs |
|---|---|
| decor | `street` (personnage de x = -2,6 à 2,6 ; hors champ au-delà de ±1,5 en plan large) |
| pose | `debout`, `attente` (face caméra, bras le long du corps), `surpris`, `pointe`, `brasCroises` ; `mirror: true` pour l'inverser |
| expression | `neutre`, `joie`, `surprise`, `colere`, `malice` |
| outfit | `base`, `casquette`, `lunettes`, `bureau` |
| actions | `walk {to, speed}`, `turn {to: camera/left/right}`, `pose {pose, spring, dur}`, `expression`, `react {kind: surprise/jump/flinch}`, `jab`, `blink`, `look {look:[x,y]}`, `outfit` |
| camera.framing | `wide` (rue entière), `medium` (en pied), `close` (genoux-tête), `face` (visage) ; `offsetX` pour varier l'angle |

Automatique, ne pas l'écrire : lèvres sur la voix, sous-titres, clignements (~3 s), respiration à l'arrêt,
regard dans le sens de la marche, arrêt de la marche sur les deux pieds.

Manquent encore (brief) : poses haussement d'épaules, mains sur hanches, choc, réflexion, victoire, course, assis, salut ;
expressions triste, sceptique, peur ; autres décors. S'il en faut un, l'ajouter au moteur (une fois, réutilisable),
le montrer sur une planche, le faire valider, puis seulement l'utiliser.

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
