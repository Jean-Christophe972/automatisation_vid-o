# Image de l'orchestrateur, déployée par Railway à chaque push sur main.
# Python (orchestrateur) + Node 24 (Remotion) + Chrome Headless Shell (rendu) + ffmpeg (voix, contrôle qualité).
FROM node:24-bookworm-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PATH=/opt/venv/bin:$PATH \
    WHITELIST_PATH=/app/config/sources_whitelist.yaml \
    STORYBOARD_SCHEMA_PATH=/app/packages/schemas/storyboard.json \
    STORY_PART_SCHEMA_PATH=/app/packages/schemas/story_part.json \
    REMOTION_DIR=/app/apps/stories \
    MASCOT_REF_PATH=/app/assets/characters/mascotte_ref.png

# Python 3.11 (Debian bookworm), ffmpeg, et les bibliothèques dont Chrome Headless Shell a besoin.
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       python3 python3-venv ffmpeg fonts-dejavu-core ca-certificates \
       libnss3 libdbus-1-3 libatk1.0-0 libatk-bridge2.0-0 libgbm1 libasound2 libxrandr2 libxkbcommon0 \
       libxfixes3 libxcomposite1 libxdamage1 libpango-1.0-0 libcairo2 libcups2 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
RUN python3 -m venv /opt/venv
COPY apps/orchestrator/pyproject.toml apps/orchestrator/
COPY apps/orchestrator/contentmachine apps/orchestrator/contentmachine
RUN pip install ./apps/orchestrator

# Le reste s'installe sous l'utilisateur « app » : Remotion écrit son cache et son navigateur dans node_modules.
RUN useradd --create-home app && chown app /app
USER app
COPY --chown=app package.json package-lock.json .nvmrc ./
COPY --chown=app apps/stories/package.json apps/stories/
RUN npm ci --omit=dev --no-audit --no-fund
COPY --chown=app apps/stories apps/stories
RUN cd apps/stories && npx remotion browser ensure
COPY --chown=app config config
COPY --chown=app packages packages
COPY --chown=app assets assets

# Railway fournit $PORT
CMD ["sh", "-c", "uvicorn contentmachine.api:app --host 0.0.0.0 --port ${PORT:-8000}"]
