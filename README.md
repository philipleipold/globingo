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
├── AGENTS.md   # Project conventions and agent instructions
└── README.md
```

Frontend and backend are independent apps, each with its own `package.json`.

## Prerequisites

- Node.js 22 or newer
- pnpm (`curl -fsSL https://get.pnpm.io/install.sh | sh -`)
- Docker and Docker Compose (for PostgreSQL, once the database is set up)

## Local setup

```bash
git clone git@github.com:philipleipold/geobingo.git
cd geobingo

cd frontend && pnpm install && cd ..
cd backend && pnpm install && cd ..

cp .env.example .env   # then fill in the values
```

The root `.env` holds tokens for tooling (GitHub, Plane). It is git-ignored — never commit it.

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

## Contributing

Tickets are managed in Plane with IDs like `PLGEO-12`. Every branch and commit references a ticket:

- Branch: `PLGEO-12-short-description`
- Commit: `feat(PLGEO-12): add lobby screen`

See the "Branching and Commits" section in [AGENTS.md](AGENTS.md) for the full conventions.
