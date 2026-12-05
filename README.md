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
