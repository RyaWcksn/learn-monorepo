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

## CI/CD (`.github/workflows/ci.yml`)

1. **check**: lint, typecheck, test (against a Postgres service), build.
2. **docker**: a matrix over `api`, `web` and `admin`. Builds every image on PRs. On `main` and `v*` tags it pushes to `ghcr.io/<owner>/<repo>/<app>` tagged with the commit SHA, `latest` (main) and semver (tags).
3. **deploy** (optional): runs on `main` when the repo variable `DEPLOY_ENABLED=true`. It SSHes to a server and runs `docker compose pull && up` with `IMAGE_TAG=<sha>`. Required secrets: `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, `DEPLOY_PATH` (the directory holding `docker-compose.yml` and `.env`).
