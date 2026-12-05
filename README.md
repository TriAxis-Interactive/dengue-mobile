# dengue-mobile

Citizen reporting app for the Dengue Early-Warning system.

This app connects the public to the system. Citizens photograph possible mosquito breeding sites and submit reports so authorities can act on real-world observations.

## What this repo does

- **Photo capture** — Let users take or select photos of potential breeding sites.
- **Report submission** — Send reports through the backend; photos are stored in cloud S3.
- **Report history** — Show the user’s past submissions and status.
- **Offline-friendly queue** — Hold reports when connectivity is poor and sync when possible.
- **Notifications / APIs** — Receive alerts and status updates from the backend where supported.

## What this repo does not do

- Run CNN or forecasting models on-device as the source of truth
- Talk to S3 or `dengue-ml` directly (all traffic goes through `dengue-backend`)
- Own the shared API contract (consumes clients / types from `dengue-shared`)

## Scaffold status

App tree is a **scaffold** (empty stubs). Implement capture/submit/history against `dengue-backend` public APIs only.

## Team ownership

| GitHub | Role |
|--------|------|
| **ssg1113** | Primary owner — citizen UI and backend data access |
| **ashmax77** | Does not own this app; CNN results appear asynchronously via backend |

Public backend paths: see `dengue-backend/README.md` (ssg1113). Org rules: `dengue-shared/CONTRIBUTING.md`.

## Pinned contract

Pin `dengue-shared` tag **`v0.1.0`** (or newer). Prefer OpenAPI codegen; until then use `@dengue-aware/shared` enums from `dengue-shared/packages/ts`.

## How this app gets data

1. Set `EXPO_PUBLIC_API_BASE_URL` (see `.env.example`) to the backend `/v1` base.
2. Send `Authorization: Bearer <JWT>` on protected routes.
3. Submit photos with `POST /reports` (multipart). Do not upload to S3 from the app.
4. Never call `/internal/ml/*`.

## Branch naming

`mobile/<topic>` — e.g. `mobile/camera-report`.
