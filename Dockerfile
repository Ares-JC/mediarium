# syntax=docker/dockerfile:1
FROM oven/bun:1-alpine AS base

# --- Prune workspace for Docker layer caching ---
FROM base AS prepare
WORKDIR /app
RUN bun add -g turbo@^2
COPY . .
RUN turbo prune @mediarium/web @mediarium/server --docker

# --- Install dependencies (cached by package.json + lockfile only) ---
FROM base AS deps
WORKDIR /app
COPY --from=prepare /app/out/json/ .
RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --no-save --frozen-lockfile

# --- Build ---
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/ .
COPY --from=prepare /app/out/full/ .

# Lingui config lives at monorepo root — turbo prune doesn't include it
COPY lingui.config.ts .

ARG APP_VERSION=1.7.27
ARG GIT_COMMIT_SHA
ENV NODE_ENV=production
ENV APP_VERSION=${APP_VERSION}
ENV GIT_COMMIT_SHA=${GIT_COMMIT_SHA}

RUN bunx turbo run build --filter=@mediarium/web --filter=@mediarium/server

# --- Production runner ---
FROM base AS runner
WORKDIR /app

LABEL org.opencontainers.image.title="Mediarium" \
      org.opencontainers.image.description="Rastreador autoalojado de series, películas, anime, manga, libros y juegos" \
      org.opencontainers.image.source="https://github.com/Ares-JC/mediarium" \
      org.opencontainers.image.licenses="AGPL-3.0-only AND MIT"

ARG APP_VERSION=1.7.27
ARG GIT_COMMIT_SHA
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV DATA_DIR=/data
ENV APP_VERSION=${APP_VERSION}
ENV GIT_COMMIT_SHA=${GIT_COMMIT_SHA}

# API server + packages
COPY --from=builder --chown=bun:bun /app/apps/server/ ./apps/server/
COPY --from=builder --chown=bun:bun /app/packages/ ./packages/
COPY --from=builder --chown=bun:bun /app/node_modules/ ./node_modules/

# Built SPA
COPY --from=builder --chown=bun:bun /app/apps/web/dist/ ./apps/web/dist/

# Licenses (Mediarium AGPL-3.0, Sofa's MIT notice)
COPY --chown=bun:bun LICENSE NOTICE LICENSE-SOFA-MIT ./

# DB migrations
COPY --from=builder --chown=bun:bun /app/packages/db/drizzle/ ./packages/db/drizzle/

RUN mkdir -p /data && chown bun:bun /data
USER bun
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=15s --retries=3 \
  CMD ["bun", "-e", "fetch('http://localhost:3000/api/health').then(r=>process.exit(+!r.ok)).catch(()=>process.exit(1))"]

CMD ["bun", "apps/server/src/index.ts"]
