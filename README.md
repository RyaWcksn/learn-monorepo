# monorepo-example

Bun-only monorepo (Bun workspaces, Bun runtime, `bun test`, `Bun.serve`, Bun's built-in Postgres client).

| App             | Path              | Stack                                        | Dev port | Compose port |
| --------------- | ----------------- | -------------------------------------------- | -------- | ------------ |
| Backend API     | `apps/api`        | `Bun.serve` + `Bun.SQL` (Postgres)           | 3000     | 3000         |
| UI Client       | `apps/web`        | TanStack Start (React, Vite)                 | 3001     | 3001         |
| Admin dashboard | `apps/admin`      | TanStack Start (React, Vite)                 | 3002     | 3002         |
| Shared code     | `packages/shared` | Types + Bun production server for Start apps |          |              |

The UIs call the API from the server side through TanStack Start server functions (`src/server/api.ts`) using `API_URL`, so the API needs no CORS setup and does not have to be public.

## Getting started

```sh
bun install
cp .env.example .env
bun run db:up          # start Postgres only (docker compose)
bun run dev            # api + web + admin with hot reload
```

## Scripts (root)

| Script                                              | What it does                                         |
| --------------------------------------------------- | ---------------------------------------------------- |
| `bun run dev` / `dev:api` / `dev:web` / `dev:admin` | Dev servers                                          |
| `bun run build`                                     | Build all apps into each app's `dist/`               |
| `bun run typecheck`                                 | `tsc --noEmit` in every workspace                    |
| `bun run test`                                      | `bun test` (DB tests run when `DATABASE_URL` is set) |
| `bun run lint` / `lint:fix`                         | Biome lint and format check                          |
| `bun run docker:up` / `docker:down`                 | Full stack in Docker                                 |

## Docker

Each app has its own multi-stage image (`apps/<app>/Dockerfile`, built from the repo root). The build stage installs only that app's workspace deps; the runtime stage is `oven/bun:*-slim` holding only the bundled `dist/`, with no `node_modules`.

```sh
docker compose up -d --build   # postgres + api + web + admin
docker build -f apps/web/Dockerfile -t web .
```

Healthchecks: API `GET /health` (liveness) and `GET /ready` (checks the DB); UIs `GET /healthz`.

## Production on a VPS (`docker-compose.prod.yml`)

Runs the published GHCR images behind an existing Caddy that lives in another compose project. **No ports are published on the host.**

| Container                 | Networks                    | Reachable from                                      |
| ------------------------- | --------------------------- | --------------------------------------------------- |
| `learn-monorepo-postgres` | `internal`                  | API only                                            |
| `learn-monorepo-api`      | `internal`                  | UIs only (server-side calls)                        |
| `learn-monorepo-web`      | `internal`, `reverse-proxy` | Caddy                                               |
| `learn-monorepo-admin`    | `internal`, `reverse-proxy` | Caddy                                               |
| `learn-monorepo-wud`      | `reverse-proxy`             | Caddy (UI); it also uses this network to reach GHCR |

`internal` is an `internal: true` network: Postgres and the API cannot reach the internet, and nothing on `reverse-proxy` can reach them. Every service and container name is prefixed with `learn-monorepo-`, so nothing collides with other projects on the shared network.

```sh
# on the VPS, in e.g. /srv/learn-monorepo
cp .env.example .env          # set POSTGRES_PASSWORD (required)
cp wud.env.example wud.env    # set the WUD admin password (+ GHCR token if packages are private)
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d
```

Caddyfile (in your Caddy project, which is attached to the `reverse-proxy` network):

```caddy
app.example.com {
	reverse_proxy learn-monorepo-web:3000
}

admin.example.com {
	reverse_proxy learn-monorepo-admin:3000
}

wud.example.com {
	reverse_proxy learn-monorepo-wud:3000
}
```

The admin app has no login of its own yet. Protect it in Caddy (`basic_auth`, an IP allowlist or forward auth) before exposing it.

## Auto-update with What's Up Docker (WUD)

In `docker-compose.prod.yml` WUD always runs. In the local `docker-compose.yml`, the optional `wud` profile runs [What's Up Docker](https://github.com/getwud/wud) 9.x. Every 5 minutes it checks GHCR for a new digest of the `:latest` tag of `api`, `web` and `admin` (Postgres is never touched). When it finds one, it pulls the image and recreates that container with the same config. If the new container fails its healthcheck, WUD rolls back, and it prunes the old image afterwards. The web UI is at http://localhost:3003.

On the server:

```sh
cp wud.env.example wud.env        # set the admin password; add a GHCR token if packages are private
cat >> .env <<'ENV'
IMAGE_REGISTRY=ghcr.io/ryawcksn/learn-monorepo
IMAGE_TAG=latest
COMPOSE_PROFILES=wud
ENV
docker compose pull && docker compose up -d
```

WUD uses its `docker` trigger rather than its `docker-compose` trigger, because the compose trigger rewrites the `image:` lines and would break the `${IMAGE_REGISTRY}`/`${IMAGE_TAG}` variables. This is a pull-based alternative to the SSH `deploy` job, so use one or the other.

## CI/CD (`.github/workflows/ci.yml`)

1. **check**: lint, typecheck, test (against a Postgres service), build.
2. **docker**: a matrix over `api`, `web` and `admin`. Builds every image on PRs. On `main` and `v*` tags it pushes to `ghcr.io/<owner>/<repo>/<app>` tagged with the commit SHA, `latest` (main) and semver (tags).
3. **deploy** (optional): runs on `main` when the repo variable `DEPLOY_ENABLED=true`. It SSHes to a server and runs `docker compose pull && up` with `IMAGE_TAG=<sha>`. Required secrets: `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, `DEPLOY_PATH` (the directory holding `docker-compose.yml` and `.env`).
