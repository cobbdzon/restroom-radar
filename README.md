# Restroom Radar

Curated restrooms for Mapúa University Intramuros Campus.

## Running the demo

The demo is read-only and backed by client-side mock data, so it ships as a single nginx container serving the built SPA (no API, no database).

```sh
docker compose up --build
```

Open <http://127.0.0.1:8080>. The port binds to all interfaces for an upstream reverse proxy; override it with `CLIENT_PORT=3000 docker compose up --build`. TLS belongs to the proxy.

## Checks

```sh
bun run check
```

Runs Biome, workspace + tool types, executable rule tests, and the context audit. The deploy contract and client-only bundle are checked by `tools/rules/architecture.ts` and `tools/demo-build.test.ts`.
