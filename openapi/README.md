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
4. **Otherwise** — no file is created; CI still passes (see `.github/workflows/ci.yml`).

In CI, checkout only the FE repo unless you use a monorepo workflow; then ensure BE `openapi.json` is committed or copied in a prior step.
