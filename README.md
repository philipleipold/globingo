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
├── docker-compose.yml  # PostgreSQL for local development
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

- The root `.env` holds tokens for tooling (GitHub, Plane).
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

## Contributing

Tickets are managed in Plane with IDs like `PLGEO-12`. Every branch and commit references a ticket:

- Branch: `PLGEO-12-short-description`
- Commit: `feat(PLGEO-12): add lobby screen`

See the "Branching and Commits" section in [AGENTS.md](AGENTS.md) for the full conventions.
