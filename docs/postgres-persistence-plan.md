# Backend Persistence Status

**Status: shelved.** The API contract (`GET /restrooms` → `Restroom[]`, `GET /restrooms/:id`) is live and tested.

Executable source of truth:

- `shared/src/types/index.ts` — the `Restroom` contract and enum tuples.
- `server/src/db/schema.ts` — Drizzle schema: shared-derived enums, buildings lookup, floor/count/rating-range/presence checks, tags GIN index, `numeric(2,1)` ratings.
- `server/src/db/mappers.ts` — flat row → `Restroom`; null ratings when `reviewCount` is 0.
- `server/src/db/repository.ts` / `in-memory.ts` — async repository interface and in-memory implementation.
- `tools/data.test.ts` — schema/constants/mappers parity, campus ID scheme, rating steps, fixtures parity.
- `tools/api.test.ts` — route contract, 404 payload, repository behavior.

Open work if resumed: implement `server/src/db/postgres.ts`, `db/client.ts`, Drizzle migrations/seed script, and `DATABASE_URL` composition-root selection. Keep `pg` via `drizzle-orm/node-postgres`: `create()` needs atomic transactions and `pg` is the mature choice under Bun; revisit `bun-sql` only if read performance demands it.
