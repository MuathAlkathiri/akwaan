FROM node:20-bookworm-slim AS deps

WORKDIR /app

COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json
# ONNX Runtime 1.21 bundles CPU binaries; skip its optional CUDA download.
RUN ONNXRUNTIME_NODE_INSTALL_CUDA=skip npm ci

FROM node:20-bookworm-slim AS build

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/package.json /app/package-lock.json ./
COPY --from=deps /app/backend/package.json ./backend/package.json
COPY --from=deps /app/backend/node_modules ./backend/node_modules
COPY --from=deps /app/frontend/package.json ./frontend/package.json
COPY --from=deps /app/frontend/node_modules ./frontend/node_modules
COPY . .
RUN npm run build --workspace backend

FROM node:20-bookworm-slim AS prod-deps

WORKDIR /app

COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json
RUN ONNXRUNTIME_NODE_INSTALL_CUDA=skip npm ci --omit=dev
RUN npm prune --omit=dev

FROM node:20-bookworm-slim AS runner

WORKDIR /app

# python3 stays for wigolo (content-engine evidence retrieval), which shells out
# to it for its optional SearXNG backend and falls back to its core backend
# without it. yt-dlp left with the legacy audio pipeline and stays gone.
# ffmpeg is back (owner, 2026-12-08) for one job only: the content engine
# cuts the sung part of a song out of its 30-second store preview
# (AudioTrimmerService). It downloads nothing itself.
# yt-dlp is back on trial (owner, 2026-12-11): only the admin YouTube probe
# (`YoutubeProbeService`) calls it, to learn whether this host is allowed to
# fetch a clip at all. Nothing in the engine uses it yet.
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates ffmpeg python3 python3-pip tini \
  && pip3 install --no-cache-dir --break-system-packages "yt-dlp[default]" \
  && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production
ENV NODE_PATH=/app/backend/node_modules:/app/node_modules
ENV PORT=3000

COPY --from=prod-deps --chown=node:node /app/package.json /app/package-lock.json ./
COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=prod-deps --chown=node:node /app/backend/package.json ./backend/package.json
COPY --from=prod-deps --chown=node:node /app/backend/node_modules ./backend/node_modules
COPY --from=build --chown=node:node /app/backend/dist ./backend/dist
# What the composer draws with: its Arabic font and its library of drawn
# things. Without them names render as empty boxes and puzzles stay plain.
COPY --from=build --chown=node:node /app/backend/assets ./backend/assets
COPY --from=build --chown=node:node /app/ai/.opencode ./ai/.opencode
# Sourced datasets the engine reads at runtime (FC27 card sidecars, GTA store
# prices). Without them sourced families refuse every slot as exhausted.
COPY --from=build --chown=node:node /app/content-sources/video-games ./content-sources/video-games
# The Food World's dish records and sourced numbers. Without them «لا تحرقها»
# refuses every batch with LA_TAHRIQHA_NO_APPROVED_DISH.
COPY --from=build --chown=node:node /app/content-sources/food ./content-sources/food
# The anime World's lists of pictured subjects for القنبلة. Without them its
# listed families let the model name the subject.
COPY --from=build --chown=node:node /app/content-sources/anime ./content-sources/anime
# The places of «عالم الدول». Without them «رسالة من المسافر» refuses every
# batch with TRAVEL_CALL_PLACES_EXHAUSTED.
COPY --from=build --chown=node:node /app/content-sources/world ./content-sources/world
# The Movies World's film lists. Without them «القطها» refuses every batch
# with no film left.
COPY --from=build --chown=node:node /app/content-sources/movies ./content-sources/movies

ENV ENGINE_AUTHORING_ROOT=/app

RUN mkdir -p uploads .cache && chown -R node:node uploads .cache

USER node

EXPOSE 3000

# tini is PID 1, not Node: a PID 1 process ignores any signal it has no
# handler for, so a SIGTERM during startup (before the presence handler is
# installed) or with PRESENCE_SIGTERM_RELEASE=false would otherwise wait for
# Render's SIGKILL. tini forwards signals and reaps orphaned children (such as
# wigolo's). Node is started directly, not through npm, so it receives them.
ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "backend/dist/main.js"]
