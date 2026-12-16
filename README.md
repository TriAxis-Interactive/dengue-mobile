# dengue-mobile

Citizen **reporting app** for the Dengue Early-Warning system (Sri Lanka).

Members of the public photograph possible mosquito breeding sites and submit reports so authorities can investigate. Photos and metadata go to [`dengue-backend`](https://github.com/TriAxis-Interactive/dengue-backend); CNN scoring happens asynchronously in [`dengue-ml`](https://github.com/TriAxis-Interactive/dengue-ml). The app never talks to S3 or ML directly.

Contract pin: [`dengue-shared` `v0.1.0`](https://github.com/TriAxis-Interactive/dengue-aware-Sri-Lanka/tree/v0.1.0).

---

## At a glance

| Area | Intended product behavior | Implementation status |
|------|---------------------------|------------------------|
| Photo capture | Camera / gallery for breeding sites | **Scaffold only** (empty screen stubs) |
| Report submit | `POST /reports` multipart → backend | **Scaffold** (`src/services/api.ts` placeholder) |
| Report history / detail | User’s past submissions + status | **Scaffold** |
| Offline queue | Queue when offline; sync later | **Scaffold** (`offlineQueue.ts` placeholder) |
| Notifications | Status / alert updates from backend | **Not started** |
| Runnable Expo app | `package.json` dependencies + screens | **Not started** — `package.json` is empty `{}` |

This README documents **what the app is supposed to cover** and how it will integrate, with honest evidence of the current scaffold.

---

## What this app is supposed to do

### 1. Capture a breeding-site photo

- Open camera or pick an image.  
- Attach coarse location / district context as required by the OpenAPI report schema.  
- Keep capture UX lightweight for field use.

**Planned files:** `src/screens/CameraReportScreen.tsx`, `src/components/CameraCapture.tsx`, `src/utils/image.ts` (present as empty stubs today).

### 2. Submit through the backend only

```text
Citizen → dengue-mobile → POST /v1/reports (multipart)
                       → dengue-backend stores photo + enqueues CNN
                       → dengue-ml scores later
                       → dengue-web shows report + CNN
```

- **Do not** upload to S3 from the app. Photos are stored by the backend; the app only sends multipart `POST /reports`.  
- **Do not** call `/internal/ml/*` or use S3 keys. Load images from the returned HTTP `photoUrl` (`GET /media/reports/{id}/photo`).  
- After submit, use the `201` body or a follow-up `GET /reports/{id}` for canonical status (CNN may arrive later). Reports survive backend restart via hub JSON stores.

**Backend evidence that the API is ready:** `dengue-backend` implements `POST /reports`, serves `GET /media/reports/{id}/photo`, and enqueues pending CNN (`tests/test_reports.py`, `tests/test_cnn.py`).

### 3. History and status

- List the user’s submissions (`ReportHistoryScreen`).  
- Open detail including eventual CNN label when the backend has results (`ReportDetailScreen`).  
- Treat CNN as **eventual** — poll/refresh; do not assume analysis exists immediately after upload.

### 4. Offline-friendly queue

- When connectivity fails, hold the multipart payload locally and retry (`offlineQueue.ts`).  
- Idempotent UX: confirm with `GET` after uncertain network errors.

### 5. Alerts / notifications (later)

- Consume `GET /alerts` when the backend ships it (not in service yet).  
- Optional push notifications are out of contract `v0.1.0`.

---

## Target data flow

```mermaid
flowchart LR
  C[Citizen] --> App[dengue-mobile]
  App -->|POST /reports| B[dengue-backend]
  B --> Store[UPLOAD_DIR / S3]
  B --> Q[CNN pending]
  ML[dengue-ml] --> Q
  ML -->|cnn-results| B
  W[dengue-web] -->|GET /reports| B
  App -->|GET /reports optional| B
```

---

## How we will evaluate the mobile app

| Check | Pass criteria |
|-------|----------------|
| Submit smoke | Photo + fields → `201` from backend; file appears under upload/S3 |
| CNN latency | Report detail eventually shows label after ML daily job |
| Contract compliance | Only public OpenAPI paths; enums match `v0.1.0` |
| Offline | Queued report syncs once without duplicate chaos (confirm via GET) |
| Auth | Bearer JWT when backend enforces it |

**Today:** no device/UI tests in-repo — evaluation waits on implementing the Expo app against the already-tested backend report/CNN paths.

---

## Scaffold evidence (current tree)

| Path | State |
|------|--------|
| `package.json`, `app.json` | Empty `{}` — no Expo/RN deps pinned yet |
| `app.config.js` | Empty placeholder |
| `src/screens/*.tsx` | 0-byte stubs |
| `src/components/*.tsx` | 0-byte stubs |
| `src/services/api.ts`, `offlineQueue.ts` | 0-byte stubs |
| `assets/`, `android/`, `ios/` | `.gitkeep` only |

When implementation starts, prefer Expo (env already uses `EXPO_PUBLIC_*`) and fill these modules rather than inventing a parallel layout.

---

## Local setup (when the app is wired)

```bash
cd dengue-mobile
# after package.json is filled:
npm install   # or bun / yarn per chosen Expo template
cp .env.example .env
npx expo start
```

### Env (`.env.example`)

| Variable | Purpose |
|----------|---------|
| `EXPO_PUBLIC_API_BASE_URL` | Backend `/v1` base (default `http://localhost:8000/v1`) |

Backend CORS allows Expo origins (`http://localhost:8081`, `http://127.0.0.1:8081`, `http://localhost:19006`). Align `SERVICE_TOKEN` only on ML/backend — not in the mobile app. `GET /alerts` returns an empty list stub.

---

## Pinned contract

**`dengue-shared` tag [`v0.1.0`](https://github.com/TriAxis-Interactive/dengue-aware-Sri-Lanka/tree/v0.1.0)** ([ADR 008](https://github.com/TriAxis-Interactive/dengue-aware-Sri-Lanka/blob/v0.1.0/docs/decisions/008-lock-openapi-v0.1.0-web-aligns.md)).

Prefer OpenAPI codegen from that tag; until then use shared enums from the contract packages when published.

System overview: [`dengue-shared` README](https://github.com/TriAxis-Interactive/dengue-aware-Sri-Lanka#readme).  
Report/CNN APIs: [`dengue-backend` README](https://github.com/TriAxis-Interactive/dengue-backend#readme).

---

## Team ownership

| GitHub | Role |
|--------|------|
| **ssg1113** | Primary owner — citizen UI and public API usage |
| **ashmax77** | Does not own this app; CNN results appear asynchronously via backend |

**Branches:** `mobile/<topic>` (e.g. `mobile/camera-report`).

---

## What this repo does not do

- Run CNN or forecast models on-device as the source of truth  
- Upload directly to S3 or call `dengue-ml`  
- Define the shared API contract  

---

## Delivery status

| Item | Status |
|------|--------|
| Product intent + API contract alignment | Documented |
| Backend report + CNN pipeline to consume | Ready in `dengue-backend` / `dengue-ml` |
| Expo dependency lockfile + real screens | **Not started** |
| Offline queue + history UX | **Not started** |
| Automated tests | **Not started** |
