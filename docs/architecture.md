# Architecture

Bun + Turborepo monorepo with three workspaces: `shared`, `server`, and `client`.

- `shared/src/types/index.ts` is the single source of truth for the `Restroom` contract (`Building`, `Gender`, `RestroomTag`, `RatingDimension`, `RestroomRatings`).
- `server` is a Hono app exposing `GET /restrooms` and `GET /restrooms/:id` (`{ message: "Restroom not found" }` on 404) over a `RestroomRepository`. The default repository is in-memory; Drizzle schema and mappers live in `server/src/db/` for the shelved Postgres step.
- `client` is React 19 + Vite + TanStack Router/Query. The demo reads client-side mock data; `server/client` exposes the typed RPC helper.
- The demo deploy is one nginx container serving `client/dist` on port 8080 with an SPA fallback and `/healthz`. There is no API or database in the image.

These boundaries are executable: `tools/rules/architecture.ts`, `tools/api.test.ts`, `tools/data.test.ts`, and `tools/demo-build.test.ts`.
