# dengue-mobile

Citizen **reporting app** for the Dengue Early-Warning system (Sri Lanka).

Members of the public photograph possible mosquito breeding sites and submit reports so authorities can investigate. Photos and metadata go to [`dengue-backend`](https://github.com/TriAxis-Interactive/dengue-backend). CNN scoring happens asynchronously after the hub stores the photo. The app never talks to S3 or [`dengue-ml`](https://github.com/TriAxis-Interactive/dengue-ml) directly.

Citizens sign in with `POST /auth/login` before using the app. The access token is stored in AsyncStorage and sent as a Bearer JWT. Citizen JWTs cannot call `GET /forecasts`. Contract pin: [`dengue-shared` `v0.1.3`](https://github.com/TriAxis-Interactive/dengue-aware-Sri-Lanka/tree/v0.1.3).

---

## At a glance

| Area | Behavior | Live API? |
|------|----------|-----------|
| Login | Citizen username/password → JWT | Yes — `POST /auth/login` |
| Photo capture | Camera or gallery for breeding sites | Local Expo picker |
| Report submit | Multipart photo + location/district/notes | Yes — `POST /reports` |
| Report history / detail | Past submissions, status, eventual CNN label | Yes — `GET /reports`, `GET /reports/{id}` |
| Home alerts | Latest public alerts | Yes — `GET /alerts` |
| Offline queue | Copy photo to document storage, retry later | Local, then `POST /reports` |
| Local notifications | Queued / synced / sync failed | Device-only (no FCM/APNs) |
| Forecasts | Officer-only; not shown in this citizen app | — |

---

## What this app covers

### 1. Sign in

Splash → welcome → login → tabs. `restoreSession()` reuses a stored citizen token. Officer accounts are rejected on the login screen.

**Evidence:** `src/screens/LoginScreen.tsx`, `src/services/auth.ts`, `App.tsx`.

### 2. Capture a breeding-site photo

- Open the camera or pick from the library.  
- Attach location and optional OpenAPI `districtCode` / notes.  
- Submit `POST /reports` as multipart. Do not upload to S3; load images from the returned HTTP `photoUrl` (`GET /media/reports/{id}/photo`).

**Evidence:** `src/screens/CameraReportScreen.tsx`, `src/components/CameraCapture.tsx`, `src/services/api.ts`.

### 3. History and status

History lists the user’s submissions and any still-queued local items. Detail polls/refreshes because CNN analysis is eventual.

**Evidence:** `src/screens/ReportHistoryScreen.tsx`, `src/screens/ReportDetailScreen.tsx`.

### 4. Offline-friendly queue

If submit fails with a network error, the photo is copied into app document storage (`queued-photos/`) and that durable URI is persisted. Flush still works after the original camera cache file is gone. Uncertain network errors confirm with `GET /reports` so a retry does not create duplicates. Local notifications fire when a report is queued, when sync succeeds, and when sync fails.

**Evidence:** `src/services/offlineQueue.ts`, `src/services/offlineQueueCore.ts`, `src/services/notifications.ts`, `src/hooks/useOfflineQueue.ts`.

### 5. Home

Home shows backend health, recent reports, queued count, and `GET /alerts`. It does not call forecast routes.

---

## Data flow

```mermaid
flowchart LR
  C[Citizen] --> App[dengue-mobile]
  App -->|POST /auth/login| B[dengue-backend]
  App -->|POST /reports| B
  B --> Store[UPLOAD_DIR / S3]
  B --> Q[CNN pending]
  ML[dengue-ml] --> Q
  ML -->|cnn-results| B
  W[dengue-web] -->|GET /reports| B
  App -->|GET /reports and GET /alerts| B
```

---

## Local setup

```bash
cd dengue-mobile
npm install
cp .env.example .env
npx expo start
```

```bash
npm test
npm run typecheck
```

### Env (`.env.example`)

| Variable | Purpose |
|----------|---------|
| `EXPO_PUBLIC_API_BASE_URL` | Backend `/v1` base (default `http://localhost:8000/v1`) |

Use the citizen env-seeded account from the backend (`CITIZEN_USERNAME` / `CITIZEN_PASSWORD`). Never put `SERVICE_TOKEN`, JWT signing secrets, or S3 keys in `EXPO_PUBLIC_*`.

Backend CORS allows Expo origins (`http://localhost:8081`, `http://127.0.0.1:8081`, `http://localhost:19006`).

---

## Pinned contract

**`dengue-shared` tag [`v0.1.3`](https://github.com/TriAxis-Interactive/dengue-aware-Sri-Lanka/tree/v0.1.3)** — officer triage ([ADR 014](https://github.com/TriAxis-Interactive/dengue-aware-Sri-Lanka/blob/v0.1.3/docs/decisions/014-openapi-v0.1.3-triage.md)) plus login ([ADR 013](https://github.com/TriAxis-Interactive/dengue-aware-Sri-Lanka/blob/v0.1.3/docs/decisions/013-openapi-v0.1.2-login.md)) and HITL/media ([ADR 012](https://github.com/TriAxis-Interactive/dengue-aware-Sri-Lanka/blob/v0.1.3/docs/decisions/012-openapi-v0.1.1-hitl-media.md)).

System overview: [`dengue-shared` README](https://github.com/TriAxis-Interactive/dengue-aware-Sri-Lanka#readme).  
Report/CNN APIs: [`dengue-backend` README](https://github.com/TriAxis-Interactive/dengue-backend#readme).

---

## What this repo does not do

- Run CNN or forecast models on-device as the source of truth  
- Upload directly to S3 or call `dengue-ml`  
- Define the shared API contract  
- Deliver remote push notifications  
