# CreditIQ

AI-powered credit scoring with SHAP-style explanations and optional blockchain verification.

**Stack:** React (Vite) · FastAPI · PostgreSQL · scikit-learn

**Free cloud targets:** Vercel (frontend) · Render (backend) · Neon (database)

---

## Deployment Architecture

```
GitHub (auto-deploy on push)
        │
        ├──────────────► Vercel  ──► React SPA (VITE_API_URL → Render)
        │
        └──────────────► Render  ──► FastAPI + uvicorn
                              │
                              └──── Neon PostgreSQL (DATABASE_URL)
```

| Layer     | Service | Role                          |
|-----------|---------|-------------------------------|
| Frontend  | Vercel  | Static Vite build             |
| Backend   | Render  | FastAPI Web Service (free)    |
| Database  | Neon    | Managed PostgreSQL (free)     |

---

## Local Setup

### Prerequisites

- Python 3.11+
- Node.js 20+
- PostgreSQL 16 (or Docker)

### 1. Clone & environment

```bash
git clone https://github.com/aditysinhania/CreditIQ.git
cd CreditIQ
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

Edit `backend/.env` with your local `DATABASE_URL` and a strong `SECRET_KEY`.  
Do **not** commit `.env` / `.env.local`. Templates stay as `.env.example`.

Optional for Docker Compose helpers: `cp .env.example .env` (Postgres password, etc.).

### 2. Database

**Option A — Docker Postgres only:**

```bash
docker compose up -d postgres
```

**Option B — Local Postgres:** create a database named `credit_scoring` and set:

```
DATABASE_URL=postgresql://postgres:password@127.0.0.1:5432/credit_scoring
```

### 3. Backend

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate
# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt

# Train ML models (first time — also runs automatically on Render/Docker build)
cd ../ml && python generate_and_train.py && cd ../backend

# Tables are also created on API startup; init_db.py is optional
python init_db.py
uvicorn app.main:app --host 0.0.0.0 --reload --port 8000
```

API: `http://127.0.0.1:8000` · Docs: `http://127.0.0.1:8000/docs` · Health: `http://127.0.0.1:8000/health`

### 4. Frontend

```bash
cd frontend
npm install
npm run dev
```

Leave `VITE_API_URL` empty so Vite proxies `/api` to the backend (`VITE_DEV_PROXY_TARGET`, default `http://127.0.0.1:8000`).

App: `http://127.0.0.1:3000`

### 5. Full stack with Docker

From the repo root:

```bash
docker compose up --build
```

- Frontend: `http://127.0.0.1`
- API docs: `http://127.0.0.1:8000/docs`

ML models are trained during the backend image build.

---

## Connect Neon Database

1. Sign up at [neon.tech](https://neon.tech) (free tier).
2. Create a project → create a database.
3. Copy the connection string from the Neon dashboard.
4. If it starts with `postgres://`, the app converts it to `postgresql://` automatically.
5. Prefer a string that includes `?sslmode=require`.
6. Set this as `DATABASE_URL` on Render (and optionally in local `.env` for testing).

Example shape (not a real secret):

```
DATABASE_URL=postgresql://user:pass@ep-xxxx.region.aws.neon.tech/neondb?sslmode=require
```

Tables are created on backend startup (`Base.metadata.create_all`).

---

## Deploy Backend to Render

### Quick path (Blueprint)

1. Push this repository to GitHub.
2. Open [Render Dashboard](https://dashboard.render.com) → **New** → **Blueprint**.
3. Connect the `CreditIQ` GitHub repository.
4. Render reads `render.yaml` and creates the `creditiq-api` web service.
5. Set required environment variables (see below) — especially `DATABASE_URL` and `FRONTEND_URL`.
6. Deploy. Auto-deploy stays on for pushes to `main`.

Build trains ML models via `scripts/render_build.sh`.  
Start binds `0.0.0.0:$PORT` via `scripts/render_start.sh`.  
Health check: `GET /health` → `{"status":"ok", ...}`.

### Manual Web Service (alternative)

1. **New** → **Web Service** → import the GitHub repo.
2. Settings:

| Setting            | Value                         |
|--------------------|-------------------------------|
| Runtime            | Python 3                      |
| Build Command      | `bash scripts/render_build.sh` |
| Start Command      | `bash scripts/render_start.sh` |
| Health Check Path  | `/health`                     |
| Plan               | Free                          |

3. Add env vars from **Required Environment Variables**.
4. After the first successful deploy, note the URL: `https://creditiq-api.onrender.com` (name may vary).

> Free-tier note: the service spins down after idle time; the first request may take ~30–60s. Build includes model training and can take several minutes.

---

## Deploy Frontend to Vercel

1. Open [Vercel](https://vercel.com) → **Add New Project** → import `CreditIQ` from GitHub.
2. Configure:

| Setting         | Value                                      |
|-----------------|--------------------------------------------|
| Root Directory  | `frontend`                                 |
| Framework       | Vite                                       |
| Build Command   | `npm run build` (default)                  |
| Output Directory| `dist` (default)                           |
| Install Command | `npm install`                              |

3. Environment variable:

| Name           | Value                                              |
|----------------|----------------------------------------------------|
| `VITE_API_URL` | `https://<your-render-service>.onrender.com/api`   |

4. Deploy. Auto-deploy runs on every push to the connected branch.
5. Copy the Vercel URL (e.g. `https://creditiq.vercel.app`).
6. Back on Render, set:

```
FRONTEND_URL=https://creditiq.vercel.app
```

(and redeploy the backend so CORS picks it up).

`frontend/vercel.json` enables SPA client-side routing.

---

## Required Environment Variables

### Backend (Render)

| Variable                     | Required | Description                                      |
|------------------------------|----------|--------------------------------------------------|
| `DATABASE_URL`               | Yes      | Neon (or other) PostgreSQL URL                   |
| `SECRET_KEY`                 | Yes      | JWT signing key (32+ random chars)               |
| `JWT_SECRET`                 | No       | Alias for `SECRET_KEY` if preferred              |
| `FRONTEND_URL`               | Yes\*    | Vercel origin, e.g. `https://….vercel.app`       |
| `CORS_ORIGINS`               | No       | Extra origins, comma-separated                   |
| `APP_ENV`                    | No       | `production` on Render                           |
| `DEBUG`                      | No       | `false` on Render                                |
| `ALGORITHM`                  | No       | Default `HS256`                                  |
| `ACCESS_TOKEN_EXPIRE_MINUTES`| No       | Default `1440`                                   |
| `GANACHE_URL`                | No       | Optional; simulation used if RPC unavailable     |
| `DEPLOYER_PRIVATE_KEY`       | No       | Blockchain deploy key                            |
| `CONTRACT_ADDRESS`           | No       | Deployed contract address                        |
| `PORT`                       | Auto     | Set by Render — do not hardcode                  |

\*Required for browser calls from the Vercel domain.

### Frontend (Vercel)

| Variable       | Required | Description                                                    |
|----------------|----------|----------------------------------------------------------------|
| `VITE_API_URL` | Yes      | Backend origin, e.g. `https://….onrender.com` **or** `…/api` ( `/api` is appended if missing) |


### Local helpers (`.env.example`)

See root `.env.example`, `backend/.env.example`, and `frontend/.env.example`. Never commit real `.env` files.

---

## Common Errors

| Symptom | Fix |
|---------|-----|
| CORS blocked from Vercel | Set `FRONTEND_URL` on Render to the exact Vercel origin (https, no trailing slash). Redeploy. |
| `connection refused` / DB errors | Check Neon `DATABASE_URL`, include `sslmode=require`, confirm the DB is active. |
| `postgres://` dialect error | Already handled — URL is normalized to `postgresql://`. |
| Frontend calls fail / 404 on `/api` | Set `VITE_API_URL` on Vercel and **redeploy frontend** (Vite embeds env at build time). |
| Render health check fails | Ensure `/health` returns 200. Confirm start uses `--host 0.0.0.0` and `$PORT`. |
| ML model file not found | Re-run build so `scripts/render_build.sh` trains models; check start uses `ml/models`. |
| Render free sleep / timeout | First request after idle wakes the service; wait and retry. |
| Build OOM / timeout while training | Defaults use smaller N/trees/`n_jobs=1`. Raise with `CREDITIQ_TRAIN_N`, `CREDITIQ_RF_TREES`, `CREDITIQ_RF_JOBS` locally. |
| App refuses to start in production | `APP_ENV=production` blocks localhost `DATABASE_URL` and weak `SECRET_KEY`. Set Neon + a 32+ char secret. |
| Docker Desktop not running | `docker compose` needs Docker Desktop started on Windows. |
| JWT / 401 everywhere | Regenerate `SECRET_KEY` only if intentional; users must log in again after key rotation. |

---

## Project Structure

```
CreditIQ/
├── backend/                 # FastAPI (Render root of app code)
│   ├── app/                 # main, api, core, db, models, schemas, services
│   ├── Dockerfile           # build context = repo root
│   ├── requirements.txt
│   ├── init_db.py           # optional local DB bootstrap
│   └── .env.example
├── frontend/                # React + Vite (Vercel Root Directory)
│   ├── src/
│   ├── vercel.json
│   └── .env.example
├── ml/                      # Train scripts; .pkl produced at build / locally
│   └── generate_and_train.py
├── scripts/
│   ├── render_build.sh      # pip + train models
│   └── render_start.sh      # uvicorn 0.0.0.0:$PORT
├── blockchain/              # Optional local Ganache tooling (cloud uses simulation)
├── render.yaml              # Render Blueprint
├── docker-compose.yml       # Local full stack
└── .env.example             # Index of all env vars
```

---

## API Quick Reference

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/` | No | `{"status":"ok"}` |
| GET | `/health` | No | Health check |
| POST | `/api/auth/register` | No | Create user |
| POST | `/api/auth/login` | No | Login → JWT |
| POST | `/api/predictions/predict` | Yes | Score + explanations |
| GET | `/api/predictions/history` | Yes | Past predictions |
| GET | `/api/analytics/summary` | Yes | Dashboard stats |

Interactive docs: `/docs` on the backend URL.

---

## License

Academic / demo project — use at your own discretion.
