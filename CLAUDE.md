# Content Machine — « Et si demain… » & clips gaming (v4, 1er déc. 2026)

## Objectif
Comptes TikTok + YouTube Shorts à thème, production automatisée, validation humaine en 1 clic sur Telegram.
- Compte A « stories » (PRIORITÉ) : histoires « Et si demain… » en 2 parties de 45-60 s chacune (décision du 11/12 : 75 s → 8,6 s de visionnage moyen).
- Compte B « clips » : clips gaming (GTA 6, Call of Duty…) de campagnes Whop/Vyro AUTORISÉES uniquement. Après le compte A.
Volume cible : 2 à 3 histoires par jour, en montant progressivement.
On veut se démarquer des contenus faits vite : niche claire, personnage récurrent, communauté fidèle.

## Règles non négociables
- Secrets uniquement dans .env (local) et dans les variables Railway. Jamais dans le code ni dans git.
- Rien n'est publié sans validation humaine (bouton Telegram).
- Publication via APIs officielles uniquement (YouTube Data API v3, TikTok Content Posting API), pas d'automatisation de navigateur.
- Ne jamais télécharger une source hors de config/sources_whitelist.yaml.
- Réutiliser des repos open source éprouvés plutôt que tout recoder.
- Après chaque rendu, extraire quelques images, les regarder et corriger avant de dire que c'est fini.
- Petits commits clairs, une étape à la fois. `main` se redéploie automatiquement sur Railway : travailler sur une branche, fusionner après validation.

## Compte A — concept éditorial
- Le héros récurrent s'appelle KÉVIN (choisi le 11/12) : un stickman ordinaire, un peu fauché, auquel on s'identifie.
  Manie : il se mord la lèvre et dit « tranquille » juste avant que tout dérape.
  Phrase signature, dans chaque histoire au moment où le rêve commence (avant les ennuis) : « Tranquille. Qu'est-ce qui pourrait mal tourner ? »
  Le narrateur peut l'appeler Kévin ; l'accroche reste adressée au spectateur (« Et si demain… tu… »).
  Personnage universel validé le 01/12 (remplace la mascotte à casquette orange) : grosse tête ronde blanche, contour encré,
  grands yeux expressifs, col roulé bas, sweat uni sarcelle, pantalon sombre, aucun accessoire par défaut.
  Tenues et accessoires uniquement en calques selon le thème.
- Chaque histoire : un rêve « Et si demain… » qui tourne au cauchemar (tout ce que tu touches devient de l'argent, carte bancaire illimitée, ta crush est amoureuse de toi, super-pouvoir, loto…).
- On peut s'inspirer de concepts connus (roi Midas…), avec notre touche : humour, situations du quotidien.

### Structure d'une histoire
Partie 1 : hook « Et si demain… ? » dans les 2 premières secondes → le rêve et l'euphorie → premiers problèmes, de plus en plus graves → cliffhanger fort, texte final « Partie 2 sur mon compte → ».
Accroche : la 1re phrase jette direct dans l'enjeu (voix profil « hook », whoosh + impact, caméra qui bouge dès la 1re image),
sous-titres normaux (quelques mots à la fois, pas de gros bloc de texte). Chaque histoire est testée avec 3 accroches (A/B/C).
Partie 2 : rappel express de la partie 1 (5 s max) → le drama monte → retournement final → question au public (« Toi, tu aurais fait quoi ? »).

### Direction artistique (VERROUILLÉE le 01/12, remplace le style A, le rig v0.6 et les illustrations Flux v0.7)
- Tout est dessiné EN CODE dans le style cartoon encré et coloré du test Napoléon : traits à l'encre d'épaisseur variable,
  faits main (pression, bouts effilés, coins qui débordent, repasses, petites cassures), aplats découpés et décalés,
  ombres bleu-violet à bord dur, lumière chaude venant de la gauche, finition « vieux dessin animé » (grain, couleurs décalées).
- Décors : 4 à 6 plans de profondeur dessinés en SVG (ciel, fond, façades, sol, premier plan) posés à leur vraie
  distance dans une scène 3D ; la caméra bouge entre eux → vraie parallaxe (vérifiée par mesure le 01/12).
  Pas de pack Kenney, pas de low-poly, rien de cubique, pas de GLB. Premier décor : la rue (apps/stickman3d/src/sets/street).
- Personnage : rig 2D articulé (tête, torse, bras/avant-bras/mains, cuisses/tibias/pieds), IK, rotation face↔profil,
  expressions paramétriques mélangeables, synchro labiale, posé en 3D comme un plan face caméra avec ombre portée au sol.
- Mouvements de caméra : translations (travelling, dolly, grue) ; une rotation décale tout le plan de la même façon et casse
  l'effet de parallaxe, donc orbites limitées et autour du personnage. La caméra ne sort jamais du décor.
- Interdit : stickmen en traits bruts générés de zéro, IA vidéo ou IA image pour les personnages et les décors de ce compte
  (direction Flux abandonnée pour le compte A).

## Stack
- apps/orchestrator : Python FastAPI (bot Telegram, scénario, voix, contrôle qualité), déployé sur Railway (projet melodious-essence).
- apps/stickman3d : NOUVEAU moteur (Remotion 4 + @remotion/three + React Three Fiber), rendu 1080x1920, 30 fps.
  engine/ink (kit de trait fait main), engine/scenes (plans SVG → textures 3D), engine/character (rig, poses, expressions,
  anim, lip-sync), engine/captions, engine/finish (passe vieux dessin animé), sets/ (décors), compositions/.
  Rendus : `--gl=angle`, hors sandbox, sortie dans renders/stickman3d/. Une vidéo = un scenario.json (prototype : scenarios/proto.json).
- apps/stories : ancien moteur Remotion (style A, v0.6), remplacé par apps/stickman3d ; à retirer quand le pipeline aura basculé.
- LLM : scénario actuellement Gemini (story2.py) ; cible : modèles peu coûteux via OpenRouter ou Groq (variable LLM_MODEL).
- Voix off : ElevenLabs (modèle Flash par défaut pour économiser les crédits), Gemini TTS en secours. Kokoro écarté.
  Endpoint « with-timestamps » (apps/stickman3d/scripts/voice.mjs) : temps par caractère → sous-titres et lèvres.
  Clé et voix dans .env (ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID ; voix par défaut « Liam », à remplacer par une voix FR native).
  La clé locale n'a pas la permission voices_read.
  Jamais de consigne de style envoyée à la voix (elle la lisait à voix haute).
- Sous-titres : mots surlignés au rythme de la voix ; cible Whisper via l'API Groq.
- Images : plus d'IA image pour le compte A (tout en code). fal/FLUX reste disponible pour d'autres usages.
- À venir : Postgres (jobs, vidéos, stats), Redis (file de tâches), stockage Cloudflare R2.
- Pas de GPU sur Railway : tout ce qui demande un GPU passe par une API.
- Budget : plus de coût d'images pour le compte A ; reste la voix ElevenLabs et l'hébergement Railway.

## Pipeline du compte A
sujet → histoire orale complète en 2 parties (validée) → découpage en plans mot pour mot (poses, expressions, décor de la bibliothèque, bulles)
→ storyboard validé par packages/schemas → voix d'un bloc par partie, débit ajusté pour 45-60 s, coupes calées sur les pauses
→ rendu Remotion → contrôle qualité profil « story » (format, durée, son, images noires, silences, image figée) → validation Telegram → publication.
Historique : v0.3 rendu Pillow (render.py), v0.4 décors fal, v0.5 dessin animé « style C » animé par LTX-2.3 (cartoon.py).
Le rendu Remotion remplace l'animation IA et l'assemblage Pillow ; l'ancien chemin reste derrière un réglage jusqu'à validation, puis est supprimé.

## Compte B — clipper
Base : fork de mutonby/openshorts (hors dossier cloud/, licence commerciale).
Sources : campagnes gaming (Call of Duty FR d'abord, GTA 6 dès ouverture) — trailers/gameplay ET streams facecam.
Étapes : ingest (yt-dlp) → transcribe → highlights (volume + scènes + score LLM) → layout facecam/gameplay 9:16 → sous-titres + hook → review Telegram → publish → submit Whop.

## Publisher
- YouTube Data API v3 (OAuth par chaîne).
- TikTok : phase 1 mode Upload (brouillon) ou service audité ; phase 2 Direct Post après audit.

## Boucle d'apprentissage
Cron nocturne : stats par vidéo → table metrics → top 10 injectés comme exemples dans les prompts.

## Arborescence
```
apps/orchestrator/     Python : API, Telegram, scénario, voix, QA (tests dans tests/)
apps/stickman3d/       Remotion + R3F : nouveau moteur (décors en plans, personnage encré, caméra, sous-titres)
.claude/skills/        skill stickman-video (SKILL.md)
apps/stories/          ancien moteur Remotion (v0.6), à retirer
packages/schemas/      schémas JSON (storyboard)
config/                liste blanche des sources
renders/               vidéos rendues en local (ignoré par git)
reference/             repos d'inspiration, dont Anil-matcha/Open-AI-Micro-Drama-Generator (ignoré par git)
```

## Environnement local (Mac)
- Node 24 arm64 (.nvmrc) : le Node 22 installé est x64 et fait planter Chrome sous Rosetta.
- Chrome Headless Shell ne doit pas être sous ~/Desktop (protection macOS) : il est rangé dans ~/.cache/remotion/ (voir apps/stories/remotion.config.ts).
- `npm run render:test` → renders/test.mp4 ; `npm run studio` pour prévisualiser.

## Ordre de travail
Moteur stickman 3D (branche `stickman3d`) :
1. Kit de trait + décor rue en 6 plans 3D (fait, validé).
2. Personnage universel : rig, planche d'expressions et de poses, calques de tenue (fait, validé).
3. Prototype 10 s : marche pieds verrouillés, surprise, pointé, voix ElevenLabs, lèvres, sous-titres (fait, validé le 01/12).
4. Moteur piloté par scenario.json (fait le 01/12) : apps/stickman3d/scenarios/<id>.json, schéma
   packages/schemas/stickman_scenario.schema.json, validation src/scenario/validate.ts, composition « Scenario »,
   commande `node scripts/make.mjs scenarios/<id>.json` (voix + rendu + images clés). Mode d'emploi : skill stickman-video.
5. Compléter la bibliothèque : 12 poses et 8 expressions du brief, autres décors (cuisine, chambre, bureau, banque, plage).
6. Police embarquée (rendu identique sur Railway), Docker, branchement sur l'orchestrateur, puis fusion dans main.
Ensuite : Postgres, publisher, clipper, métriques.

Historique (moteur v0.6 apps/stories, branche `remotion`) : A-E faits (rig style A, pont Python → Remotion, Docker + CI,
bascule de /histoire) ; remplacé par apps/stickman3d.
