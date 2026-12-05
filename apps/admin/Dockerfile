# Build from the repo root:  docker build -f apps/admin/Dockerfile .
ARG BUN_VERSION=1.4.2

FROM oven/bun:${BUN_VERSION} AS install
WORKDIR /app
# Copy only manifests first so the dependency layer is cached
COPY package.json bun.lock ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY apps/admin/package.json apps/admin/
RUN bun install --frozen-lockfile --filter @repo/admin

FROM install AS build
ENV NODE_ENV=production
COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY apps/admin apps/admin
RUN bun run --filter @repo/admin build

# Runtime: the build is a self-contained bundle, no node_modules needed
FROM oven/bun:${BUN_VERSION}-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000
COPY --from=build --chown=bun:bun /app/apps/admin/dist/server.js ./dist/server.js
COPY --from=build --chown=bun:bun /app/apps/admin/dist/client ./dist/client
CMD ["bun", "dist/server.js"]
USER bun
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=5 \
  CMD ["bun", "-e", "const r = await fetch('http://localhost:' + (process.env.PORT ?? 3000) + '/healthz'); process.exit(r.ok ? 0 : 1)"]
