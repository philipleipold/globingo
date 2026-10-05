GeoBingo – Agent Instructions

Project Overview

GeoBingo is a multiplayer web game based on Google Street View.

Players join a shared game and receive five objects or terms they need to find by exploring Street View anywhere in the world.

When a player finds an object, the current Street View location and camera state are submitted and stored.

As soon as one player has found every item, the round ends for everyone and the game enters a shared review phase. Each bingo item is reviewed sequentially and the submitted Street View locations of all players are shown.

The initial goal is a clean and maintainable MVP. Avoid unnecessary abstractions, infrastructure, and features.

⸻

Tech Stack

Frontend

* Next.js
* React
* TypeScript
* Tailwind CSS
* Google Maps JavaScript API
* Google Street View

Backend

* Node.js
* Express.js
* TypeScript
* Socket.IO for realtime multiplayer communication

Database

* PostgreSQL
* Drizzle ORM

Development

* Docker
* Docker Compose
* pnpm

⸻

Repository Structure

The project should separate frontend and backend clearly.

geobingo/
├── frontend/
│   ├── app/
│   ├── components/
│   ├── hooks/
│   ├── lib/
│   └── types/
│
├── backend/
│   └── src/
│       ├── routes/
│       ├── services/
│       ├── db/
│       ├── sockets/
│       ├── middleware/
│       └── types/
│
├── docker-compose.yml
├── AGENTS.md
└── README.md

Do not introduce additional applications, microservices, or infrastructure unless there is a concrete requirement for them.

⸻

Architecture

Frontend Responsibilities

The Next.js application is responsible for:

* Rendering the UI
* Lobby UI
* Game UI
* Bingo board
* Google Street View integration
* Review UI
* Calling the backend REST API
* Receiving realtime updates through Socket.IO

Business rules must not rely solely on the frontend.

The frontend must not directly access PostgreSQL.

⸻

Backend Responsibilities

Express is the authoritative source of game state.

The backend is responsible for:

* Creating games
* Joining games
* Managing players
* Starting games
* Managing game state
* Validating submitted findings
* Persisting findings
* Ending the round when a player has found every item
* Starting the review phase
* Controlling review progression
* Broadcasting realtime state changes

Business logic belongs in services, not directly inside Express route handlers or Socket.IO event handlers.

⸻

Communication

Use REST for commands and persistent data operations.

Examples:

POST /api/games
GET  /api/games/:gameId
POST /api/games/:gameId/players
POST /api/games/:gameId/start
POST /api/games/:gameId/findings
GET  /api/games/:gameId/findings
GET  /api/games/:gameId/review
POST /api/games/:gameId/review/next

Use Socket.IO for realtime notifications and synchronization.

Possible events include:

player:joined
player:left
game:started
finding:submitted
review:started
review:changed
game:finished

Do not use WebSockets for operations that are better represented as normal REST requests.

Do not continuously synchronize Street View position between players.

⸻

Game Lifecycle

A game has a defined lifecycle.

LOBBY
  ↓
PLAYING
  ↓
REVIEW
  ↓
FINISHED

Transitions must be validated by the backend.

Examples:

* Only players belonging to the game may interact with it.
* Only the host may start the game.
* A game can only start from LOBBY.
* Findings can only be submitted while the game is PLAYING.
* A player has at most one finding per bingo item; submitting again while PLAYING replaces it.
* The round ends for everyone as soon as one player has found every item; there is no manual finish.
* Review progression must be synchronized between players.
* A finished game cannot return to an earlier state.

Do not trust game state supplied by the client.

⸻

Core Domain Model

The initial domain consists of four main entities.

Game

Suggested fields:

id
code
status
hostPlayerId
createdAt
startedAt
finishedAt

Player

Suggested fields:

id
gameId
name
createdAt

BingoItem

Suggested fields:

id
gameId
text
position

Each game initially contains five bingo items.

Finding

Suggested fields:

id
playerId
bingoItemId
panoramaId
heading
pitch
zoom
submittedAt

A finding represents the exact Street View state where a player claims to have found an item.

Store enough information to reconstruct the submitted view during review.

Database constraints should enforce important invariants where practical.

For example, a player should not have multiple findings for the same bingo item.

⸻

Street View

Google Street View is the game world.

Street View integration belongs in the frontend.

When submitting a finding, capture the panorama ID and the camera state:

panoramaId
heading
pitch
zoom

During review, the view is rebuilt from these values in a Street View panorama with navigation disabled.

The Google Maps Platform terms allow caching panorama IDs, but not coordinates or imagery from the Maps JavaScript API. Do not store latitude, longitude, or Street View imagery. Read the position from the panorama at runtime when needed.

Before implementing persistent storage of other Google Maps or Street View data, verify that the intended storage and reuse complies with the current Google Maps Platform terms.

⸻

Backend Structure

Keep Express routes thin.

Example:

router.post("/:gameId/findings", async (req, res) => {
  const finding = await findingService.create(
    req.params.gameId,
    req.body
  );
  res.status(201).json(finding);
});

Business rules belong in services.

export async function createFinding(...) {
  // load game
  // validate game state
  // validate player
  // validate bingo item
  // prevent duplicate submission
  // persist finding
  // emit relevant realtime event
}

Avoid putting database queries, validation, and business logic directly into route handlers.

⸻

Validation

All data received from clients must be treated as untrusted.

Validate:

* Route parameters
* Request bodies
* Game codes
* Player names
* UUIDs/IDs
* Panorama IDs and camera values
* Bingo item references
* Game state transitions

Prefer Zod for runtime request validation.

Return appropriate HTTP status codes and structured error responses.

Example:

{
  "error": {
    "code": "GAME_NOT_PLAYING",
    "message": "Findings can only be submitted while the game is running."
  }
}

⸻

TypeScript

Use TypeScript in both frontend and backend.

Avoid any.

Prefer explicit domain types.

Use enums or string unions for finite states such as:

type GameStatus =
  | "LOBBY"
  | "PLAYING"
  | "REVIEW"
  | "FINISHED";

Do not duplicate shared API types unnecessarily.

If frontend and backend need the same DTOs, introduce a small shared package only when this duplication becomes relevant.

Do not introduce a monorepo framework solely for this purpose.

⸻

Database

Use PostgreSQL with Drizzle ORM.

Database access must remain inside the backend.

Use migrations for schema changes.

Prefer database constraints for invariants that can be enforced reliably at database level.

Examples:

* unique game codes
* unique (playerId, bingoItemId) findings
* foreign key constraints

Do not manually modify production database schemas.

⸻

Realtime

Socket.IO is used for realtime game synchronization.

Use one Socket.IO room per game.

Example:

game:<gameId>

Clients join their corresponding game room.

Broadcast only information required to update clients.

Do not expose another player’s findings while the game is still being played if doing so would reveal their answers.

The REST/database state remains authoritative. Socket events notify clients that state changed.

⸻

Security

Never trust identifiers or permissions supplied by the frontend.

Backend operations must verify that:

* the player exists
* the player belongs to the game
* the player is allowed to perform the action
* host-only actions are actually performed by the host

Players authenticate with a secret token sent in the X-Player-Token header. Player ids are public and may appear in responses; tokens never do, apart from the one returned to the player who created or joined.

Do not expose secrets to the frontend.

Environment variables containing private credentials must remain server-side.

Google Maps browser keys must use appropriate Google Cloud API and website restrictions.

⸻

Coding Style

Prefer:

* small functions
* descriptive names
* explicit types
* simple control flow
* early returns
* clear separation between HTTP, business logic, and persistence

Avoid:

* unnecessary design patterns
* premature abstraction
* generic repository layers without a concrete benefit
* microservices
* event buses
* complex dependency injection
* excessive wrapper classes
* large utility modules
* speculative features

Implement the simplest solution that satisfies the current requirement cleanly.

⸻

Branching and Commits

Tickets are managed in Plane (workspace philip-leipold, project geobingo). Ticket IDs have the format PLGEO-<number>, e.g. PLGEO-8.

Every branch and every commit must reference a ticket. Do not invent ticket numbers. If no ticket is known for the current work, ask before creating a branch or commit.

Branches

* Branch from main.
* One branch per ticket.
* Name: PLGEO-<number>-short-description
* Use lowercase kebab-case for the description and keep it short.

Examples:

* PLGEO-8-lobby-screen
* PLGEO-12-socket-reconnect

Commits

Use Conventional Commits with the ticket ID as scope:

<type>(PLGEO-<number>): <short description>

Allowed types:

* feat – new functionality
* fix – bug fix
* refactor – code change without behaviour change
* chore – maintenance, dependencies, tooling
* infra – Docker, deployment, environment, CI
* docs – documentation only
* test – adding or changing tests
* style – formatting only, no logic change
* perf – performance improvement

Rules:

* Write the description in English, imperative mood, lowercase, no trailing period.
* Keep the subject line under 72 characters.
* One logical change per commit.
* Mark breaking changes with ! after the scope, e.g. feat(PLGEO-12)!: change game state payload.

Examples:

* feat(PLGEO-8): add lobby screen
* fix(PLGEO-14): prevent duplicate finding submission
* chore(PLGEO-3): set up backend with express and socket.io
* infra(PLGEO-5): add postgres to docker-compose

Plane API

* The API token is stored as PLANE_TOKEN in the root .env file. Never commit or print it.
* Base URL: https://api.plane.so/api/v1/workspaces/philip-leipold/projects/ad40abca-e8f0-44e5-a93b-8034ba8fcf3f/
* Authenticate with the header X-API-Key: $PLANE_TOKEN.

⸻

Agent Behaviour

Before making substantial changes:

1. Inspect the existing repository structure.
2. Understand existing conventions.
3. Reuse existing patterns where reasonable.
4. Identify which frontend/backend/database layers are affected.

When implementing a feature:

1. Implement the smallest complete change.
2. Keep business logic in the appropriate layer.
3. Add or update validation.
4. Update database migrations when required.
5. Consider multiplayer synchronization.
6. Consider whether the backend must enforce the rule.
7. Add or update tests for meaningful business logic.
8. Run relevant linting, type checking, and tests.

Do not refactor unrelated code while implementing a feature.

Do not add dependencies when the existing stack can solve the problem cleanly.

Do not silently change architectural decisions defined in this document.

If a requested change conflicts with these instructions or requires a significant architectural change, explain the conflict before implementing it.

⸻

MVP Scope

Focus initially on:

* Create game
* Join game using game code
* Player lobby
* Five bingo items
* Start game
* Street View exploration
* Submit findings
* Transition into review
* Review each player’s findings
* Finish game
* Basic reconnect handling

Keep the implementation focused on the core multiplayer GeoBingo experience.