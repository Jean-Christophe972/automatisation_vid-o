# Content Machine — « Et si demain… » & clips gaming (v3, 30 nov. 2026)

## Objectif
Comptes TikTok + YouTube Shorts à thème, production automatisée, validation humaine en 1 clic sur Telegram.
- Compte A « stories » (PRIORITÉ) : histoires « Et si demain… » en 2 parties d'environ 1 min (61-90 s chacune).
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
- Un personnage récurrent auquel on s'identifie : un stickman ordinaire, un peu fauché, avec un prénom et une petite manie (à définir).
  Mascotte validée le 30/11 : grosse tête ronde blanche, casquette orange, grands yeux, membres et t-shirt noirs. Prénom et manie encore à définir.
- Chaque histoire : un rêve « Et si demain… » qui tourne au cauchemar (tout ce que tu touches devient de l'argent, carte bancaire illimitée, ta crush est amoureuse de toi, super-pouvoir, loto…).
- On peut s'inspirer de concepts connus (roi Midas…), avec notre touche : humour, situations du quotidien.

### Structure d'une histoire
Partie 1 : hook « Et si demain… ? » dans les 2 premières secondes → le rêve et l'euphorie → premiers problèmes, de plus en plus graves → cliffhanger fort, texte final « Partie 2 → ».
Partie 2 : rappel express de la partie 1 (5 s max) → le drama monte → retournement final → question au public (« Toi, tu aurais fait quoi ? »).

### Direction artistique
- Style VERROUILLÉ le 30/11 : A · Stick Figure Story (cartoon coloré, contours nets, couleurs vives), choisi parmi 3 styles testés
  (Whiteboard et Paper Cut-out écartés, code retiré). Thème : apps/stories/src/styles/theme.ts.
- Personnages : rig SVG articulé (tête, torse, bras, jambes), poses réutilisables, expressions simples, animés dans Remotion avec easing.
- Décors : bibliothèque générée une seule fois par IA (cuisine, rue, chambre, bureau, banque, plage…), réutilisée d'une histoire à l'autre, style cohérent.
- Interdit : stickmen en traits bruts générés de zéro (rendu jugé trop pauvre). Pas d'IA vidéo payante pour les stickmen.
- DIRECTION DU 01/12 (remplace le rendu vectoriel, jugé « très moche » en production) : chaque plan est une
  illustration IA FLUX.2 klein 4B edit (fal) avec la mascotte en référence (assets/characters/mascotte_ref.png),
  style épuré (aplats, décors simples) ; animation « niveau 2 » = décor vidé + personnages détourés (BiRefNet)
  animés en 2,5D par Remotion (composition IllustratedPart). ~0,02 $ par plan, ~0,3 $ par partie.
  Niveau 3 (animation IA LTX par plan) écarté pour l'instant : plus cher et instable ; à réévaluer sur 1-2 moments
  forts si les vues suivent. Comparatifs : /comparer (modèles d'images), /niveaux (2,5D vs IA).

## Stack
- apps/orchestrator : Python FastAPI (bot Telegram, scénario, voix, contrôle qualité), déployé sur Railway (projet melodious-essence).
- apps/stories : Remotion (Node 24 / React / TypeScript), rendu 1080x1920, 30 fps. Appelé par l'orchestrateur avec un JSON par partie.
- LLM : scénario actuellement Gemini (story2.py) ; cible : modèles peu coûteux via OpenRouter ou Groq (variable LLM_MODEL).
- Voix off : ElevenLabs (modèle Flash par défaut pour économiser les crédits), Gemini TTS en secours. Kokoro écarté.
  Jamais de consigne de style envoyée à la voix (elle la lisait à voix haute).
- Sous-titres : mots surlignés au rythme de la voix ; cible Whisper via l'API Groq.
- Images : fal, FLUX.2 klein 4B edit pour chaque plan (mascotte en référence) + BiRefNet pour le détourage.
- À venir : Postgres (jobs, vidéos, stats), Redis (file de tâches), stockage Cloudflare R2.
- Pas de GPU sur Railway : tout ce qui demande un GPU passe par une API.
- Budget : ~0,6 $ d'images par histoire (2 parties) en plus de la voix ; à 3 histoires/jour ≈ 55 $/mois
  (au-dessus de l'objectif initial de 13-20 $/mois, accepté pour la qualité ; à surveiller).

## Pipeline du compte A
sujet → histoire orale complète en 2 parties (validée) → découpage en plans mot pour mot (poses, expressions, décor de la bibliothèque, bulles)
→ storyboard validé par packages/schemas → voix d'un bloc par partie, débit ajusté pour 61-90 s, coupes calées sur les pauses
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
apps/stories/          Remotion : compositions, rig, scènes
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
Intégration Remotion (branche `remotion`) :
A. Préparation : apps/stories + CLAUDE.md fusionné (fait).
B. Rig du personnage (12 poses, 8 expressions) + scène test de 10 s, style A verrouillé (fait).
C. Pont Python → Remotion (fait) : composition StoryPart pilotée par packages/schemas/story_part.json, contentmachine/stickman.py
   (découpage LLM en poses/expressions/décors avec repli heuristique, voix normalisée, rendu, QA). Essai local :
   `python -m contentmachine.stickman --story tests/fixtures/mensonge_story.json` (voix factice) ou `--real`.
D. Docker (Node + Chrome) + CI qui rend une vidéo, vérification des ressources Railway (fait : la CI rend les 2 parties
   dans l'image et passe le contrôle qualité ; service Railway limité à 8 vCPU / 8 Go, largement suffisant).
E. Bascule de /histoire sur Remotion (fait, v0.6) ; STORY_RENDERER=fal garde l'ancien chemin LTX jusqu'à sa suppression.
F. Production automatique : chaque nuit, N histoires générées ; le matin, un récapitulatif Telegram avec un bouton
   par vidéo ; les vidéos validées partent aux heures prévues via les APIs officielles (Postgres, publisher).
Ensuite : bibliothèque de 5 décors, Postgres, publisher, clipper, métriques.
