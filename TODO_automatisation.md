# TODO automatisation (plus tard)

Décision du 11/12 : on valide d'abord que le compte marche sur TikTok en postant à la main
(dossiers `renders/a_poster/NNN-<id>/`). Rien n'est fusionné dans `main` d'ici là.

## 1. Rendu sur Railway
- Embarquer la police (rendu identique au Mac) et `public/sfx`, `public/music`.
- Image Docker du moteur `apps/stickman3d` (Chrome headless, `--gl=angle` ou swangle sans GPU).
- Worker : lit `stories/queue/`, rend, contrôle qualité, exporte. Zéro appel à Claude (`STORY_SOURCE=queue`).
- Fusion de `stickman3d` dans `main` seulement après accord (main se redéploie automatiquement).

## 2. Validation Telegram + publication
- Bot Telegram : vidéo + couverture + légende, boutons Valider / Refuser. Rien ne part sans validation.
- YouTube Shorts : YouTube Data API v3 (projet Google Cloud + OAuth de la chaîne).
- TikTok : Content Posting API, mode Upload (brouillon) d'abord ; app développeur à créer par le propriétaire
  du compte (URL conditions + confidentialité, vidéos de démo pour l'audit). Direct Post après audit.

## 3. Boucle d'apprentissage
- Cron nocturne : stats par vidéo (durée moyenne de visionnage, % de vues complètes) → table metrics.
- Les meilleures histoires servent d'exemples pour les suivantes ; choix automatique de l'accroche gagnante (A/B/C).
- En attendant : stats transmises à la main, conclusions notées dans `stories/README.md`.
