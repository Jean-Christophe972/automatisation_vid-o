---
name: stickman-video
description: Produit un Short vertical « Et si demain… » (1080x1920, 30 fps) avec le personnage universel encré dans un décor en plans 3D, voix ElevenLabs, lèvres synchronisées et sous-titres mot par mot, à partir d'une idée ou d'un script. À utiliser quand l'utilisateur demande une vidéo, une scène ou une partie d'histoire pour le compte A.
---

# stickman-video

Le moteur (apps/stickman3d) est écrit une fois pour toutes. Pour une vidéo, on ne dessine rien et on ne
réécrit pas d'animation : on choisit des éléments existants et on les minute.

## État actuel (01/12/2026)

- Fait et validé : kit de trait, décor `street`, personnage universel, prototype `Proto10s`.
- PAS ENCORE FAIT : le format `scenario.json` et la composition générique qui le lit. Tant qu'ils n'existent pas,
  une nouvelle vidéo = une nouvelle composition calquée sur `src/compositions/Proto10s.tsx`, qui n'appelle que les
  fonctions du moteur (poses, expressions, `walkPose`, `lerpPose`, `speak`, `blinkAt`, `Captions`, `Character3D`, `SetView`).
  Si une demande exige ce format, le dire à l'utilisateur et proposer de le construire d'abord (étape 4 de CLAUDE.md).

## Bibliothèque disponible (n'utiliser que celle-ci)

- Décors (`src/sets/`) : `street` (rue parisienne, 6 plans ; personnage à z ≈ -6,2 m sur le trottoir).
- Poses (`POSES` dans `engine/character/presets.ts`) : `debout`, `pointe`, `brasCroises` ; cycle `walkPose(phase, facing)`.
  Le brief en demande 12 : manquent haussement d'épaules, mains sur hanches, choc, réflexion, victoire, course, assis, salut.
- Expressions (`EXPRESSIONS`) : `neutre`, `joie`, `surprise`, `colere`, `malice`.
  Manquent : triste, sceptique, peur.
- Tenues (`OUTFITS`) : `base` (par défaut), `casquette`, `lunettes`, `bureau`.
- Mains : `relaxed`, `open`, `fist`, `point`, `hidden` (`pointViewer` existe mais se lit mal : ne pas l'utiliser).
- Sous-titres : `Captions` (mot actif jaune #ffe21a, en haut du cadre, au niveau des toits).

Si un élément manque, l'ajouter au moteur (une fois, réutilisable), le montrer sur une planche, le faire valider,
puis seulement l'utiliser dans la vidéo.

## Déroulé

1. Découper le script en scènes de 2 à 5 s. Partie 1 : hook « Et si demain… ? » dans les 2 premières secondes.
2. Générer la voix, une réplique par appel :
   `node apps/stickman3d/scripts/voice.mjs <id> "<texte>"` → `public/voice/<id>.mp3` + `<id>.json` (temps par mot et par lettre).
   Ne jamais mettre de consigne de style dans le texte (la voix la lirait).
3. Caler les actions sur les mots (`json.words[i].t0`) : geste sur le mot fort, clignements toutes les 2 à 4 s,
   respiration pendant les temps morts.
4. Caméra : translations uniquement (travelling, dolly, grue), cible qui suit le personnage ; jamais de plan fixe de plus
   de 4 s ; varier le cadrage toutes les 2 à 3 s ; ne jamais sortir du décor (vérifier les bords sur les images).
5. Rendre (hors sandbox, Node 24 arm64) depuis apps/stickman3d :
   `npx remotion render src/index.ts <Composition> ../../renders/stickman3d/<nom>.mp4 --gl=angle`
6. Extraire au moins 5 images clés (ffmpeg fourni : `node_modules/@remotion/compositor-darwin-arm64/ffmpeg`, avec
   `DYLD_LIBRARY_PATH` sur ce dossier), les regarder, corriger, et ne livrer qu'ensuite. Vérifier aussi que le son
   est présent.

## Règles

- Mouvement : jamais linéaire ; ressorts (`spring`) ou easing partout. Pendant la marche, la phase du cycle suit la
  distance parcourue (pieds verrouillés) ; un arrêt se fait sur une phase où les deux pieds touchent le sol (0,55).
- Interdit : écrire du dessin à la main dans une vidéo, créer un autre personnage, utiliser de l'IA image ou vidéo
  pour le personnage ou les décors, laisser un plan fixe plus de 4 s.
- Pointer « vers le spectateur » : pointé de côté + regard caméra (le raccourci de face ne se lit pas en 2D).
- Rien n'est publié sans validation humaine ; secrets uniquement dans `.env`.
