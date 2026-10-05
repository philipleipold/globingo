# GeoBingo

A multiplayer web game based on Google Street View. Players get five bingo items, explore Street View anywhere in the world to find them, and then review everyone's findings together.

## Tech stack

- **Frontend:** Next.js, React, TypeScript, Tailwind CSS, Google Maps / Street View
- **Backend:** Node.js, Express, TypeScript, Socket.IO
- **Database:** PostgreSQL, Drizzle ORM

## Project structure

```
geobingo/
├── frontend/   # Next.js app
├── backend/    # Express + Socket.IO server
├── caddy/      # Password wall in front of both (Caddy)
├── docker-compose.yml  # PostgreSQL, plus production builds of the app
├── AGENTS.md   # Project conventions and agent instructions
└── README.md
```

Frontend and backend are independent apps, each with its own `package.json`.

## Prerequisites

- Node.js 22 or newer
- pnpm (`curl -fsSL https://get.pnpm.io/install.sh | sh -`)
- Docker and Docker Compose (for PostgreSQL)

## Local setup

```bash
git clone git@github.com:philipleipold/geobingo.git
cd geobingo

cd frontend && pnpm install && cd ..
cd backend && pnpm install && cd ..

cp .env.example .env                  # then fill in the values
cp backend/.env.example backend/.env  # works as-is with docker compose
cp frontend/.env.example frontend/.env.local

docker compose up -d                  # start PostgreSQL
cd backend && pnpm db:migrate && cd ..
```

- The root `.env` holds tokens for tooling (GitHub, Plane) and the Maps key for the Docker build (see below).
- `backend/.env` holds the backend config (`PORT`, `FRONTEND_URL`, `DATABASE_URL`). The backend does not start without it.
- `frontend/.env.local` holds `NEXT_PUBLIC_API_URL`, the backend URL (defaults to `http://localhost:4000`), and `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`, a Maps JavaScript API key. `NEXT_PUBLIC_` values end up in the browser bundle, so never put secrets there. The Maps key is public by design; restrict it to the Maps JavaScript API and your website referrers in Google Cloud.

Both are git-ignored — never commit them.

## Running locally

Start frontend and backend in two separate terminals.

**Frontend** – http://localhost:3000

```bash
cd frontend
pnpm dev
```

**Backend** – http://localhost:4000 (health check: `/health`)

```bash
cd backend
pnpm dev
```

## Database

PostgreSQL runs in Docker on `localhost:5432` (user, password and database: `geobingo`).

```bash
docker compose up -d     # start
docker compose stop      # stop, keeps data
docker compose down -v   # remove container and data
```

The schema is defined with Drizzle in `backend/src/db/schema.ts`. To change it:

1. Edit `schema.ts`.
2. `pnpm db:generate` — writes a SQL migration to `backend/drizzle/`.
3. `pnpm db:migrate` — applies pending migrations to the database.

Run both inside `backend/`. Commit the generated migration files together with the schema change.

## Production build with Docker

Frontend and backend have Dockerfiles that build what runs in production. In front of both runs [Caddy](caddy/Caddyfile) as a password wall: every path, the API and Socket.IO included, needs a login (HTTP Basic Auth). Docker Compose starts all of it under the `app` profile, so a plain `docker compose up -d` still starts only PostgreSQL.

```bash
docker compose --profile app up --build   # build and start db, backend, frontend and caddy
docker compose --profile app down         # stop everything incl. the database, keeps data
```

- Open http://localhost:8080. Only Caddy is reachable; it sends `/api/*` and `/socket.io/*` to the backend and the rest to the frontend. It runs next to `pnpm dev`, which has no wall.
- The login comes from `AUTH_USER` and `AUTH_HASH` in the root `.env`. Caddy refuses to start without them.
- They use the same database as `pnpm dev`.
- The backend runs pending migrations on every start, before it listens.
- The frontend build takes `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` from the root `.env`. The key must allow `http://localhost:8080/*`.
- `NEXT_PUBLIC_` values are baked into the browser bundle at build time, so changing them needs `--build`.
- `API_URL` is the backend URL for server-side renders (`http://backend:4000` in Compose). Leave it empty for `pnpm dev`.

### Password

Caddy stores only a bcrypt hash, so keep the password itself somewhere safe. To set or change it:

```bash
docker run --rm caddy:2-alpine caddy hash-password --plaintext 'your-password'
```

Put the output into `AUTH_HASH`: in the root `.env` inside single quotes (the hash contains `$`), on Railway as is. Then restart Caddy (`docker compose --profile app up -d`) or redeploy it on Railway. Browsers keep the old login until they are closed.

## Deployment (Railway)

The app runs on Railway at https://globingo.philip-leipold.dev. Every service builds from `main` with the Dockerfile in its root directory. Only `caddy` has a public domain; the others are reachable through the private network only.

| Service | Root directory | Variables |
|---|---|---|
| `Postgres` | – | Railway database |
| `backend` | `/backend` | `DATABASE_URL=${{Postgres.DATABASE_URL}}`, `PORT=4000`, `FRONTEND_URL=https://globingo.philip-leipold.dev` |
| `frontend` | `/frontend` | `PORT=3000`, `API_URL=http://backend.railway.internal:4000`, `NEXT_PUBLIC_API_URL=https://globingo.philip-leipold.dev`, `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` |
| `caddy` | `/caddy` | `PORT=8080`, `FRONTEND_UPSTREAM=frontend.railway.internal:3000`, `BACKEND_UPSTREAM=backend.railway.internal:4000`, `AUTH_USER`, `AUTH_HASH` |

- The private network names (`backend`, `frontend`) must match the upstreams above. Renaming a service does not rename them; change them under *Settings → Networking*.
- The custom domain is attached to `caddy` (target port 8080); the DNS CNAME points to the target Railway shows for it. Railway handles TLS.
- The production Maps key is restricted to `https://globingo.philip-leipold.dev/*`.

## Contributing

Tickets are managed in Plane with IDs like `PLGEO-12`. Every branch and commit references a ticket:

- Branch: `PLGEO-12-short-description`
- Commit: `feat(PLGEO-12): add lobby screen`

See the "Branching and Commits" section in [AGENTS.md](AGENTS.md) for the full conventions.
