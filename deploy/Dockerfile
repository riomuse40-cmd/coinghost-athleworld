# Public server image for コインゴースト アスレワールド.
# Build context is the repository root:
#   docker build -f deploy/Dockerfile -t coinghost .
# Render and docker compose both use this file as-is.
FROM oven/bun:1-slim

WORKDIR /app

# Dependencies first, from the public build's own manifest
# (deploy/package.json replaces the Muse one, whose SDK
# dependency only exists inside Muse).
COPY deploy/package.json ./package.json
RUN bun install

# Game source: client, server actions, migrations, deploy glue.
# No icon.webp copy: the repository snapshot is text-only, so
# deploy/build.ts restores the favicon from deploy/icon.webp.b64.
COPY client ./client
COPY server ./server
COPY drizzle ./drizzle
COPY deploy ./deploy
COPY tsconfig.base.json ./tsconfig.base.json

RUN bun ./deploy/build.ts

# Local-SQLite route keeps its database here (mount a volume);
# the Turso route does not touch the disk.
RUN mkdir -p /app/data && chown -R bun:bun /app
USER bun

ENV PORT=8080
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD bun -e "fetch('http://127.0.0.1:'+(process.env.PORT||8080)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["bun", "./deploy/dist-server/server.js"]
