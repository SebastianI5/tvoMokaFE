# OpenAPI contract (FE copy)

This folder holds a snapshot of the Nest backend OpenAPI document for local tooling and CI.

## Sync

From `tvoMokaFE/`:

```bash
npm run api:sync
```

Order of resolution:

1. **Live API** — `GET http://localhost:3000/docs-json` when the backend is running with Swagger enabled.
2. **Sibling repo** — `../tvoMokaBE/openapi/openapi.json` when the monorepo layout includes both FE and BE.
3. **Existing file** — keeps `openapi/openapi.json` if already present.
4. **Otherwise** — the command exits 1. CI requires `openapi/openapi.json` to already be committed, so a frontend-only clone still has the contract.

`npm run api:sync` refreshes that committed copy from a live API or from the sibling backend. Backend CI fails when its own export drifts from `tvoMokaBE/openapi/openapi.json`. Platform routes are excluded from the document.
