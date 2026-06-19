# CreditIQ — AI-Powered Credit Scoring System with Blockchain Verification

A production-ready, portfolio-grade full-stack application that predicts credit scores (300–900) using Machine Learning, explains predictions with SHAP-style attribution, and permanently stores a tamper-proof hash of every prediction on a local Ethereum blockchain (Ganache).

---

## Tech Stack

| Layer | Technology |
|---|---|
| **ML** | Python · scikit-learn RandomForest · Feature Attribution (SHAP-style) |
| **Backend** | FastAPI · SQLAlchemy · PostgreSQL · JWT Auth · Pydantic v2 |
| **Blockchain** | Solidity 0.8.19 · Ganache · Web3.py · py-solc-x |
| **Frontend** | React 18 · Vite · Tailwind CSS · Recharts · Zustand · React Router v6 |
| **DevOps** | Docker · docker-compose · Nginx |

---

## Project Structure

```
credit-scoring-system/
├── backend/                    # FastAPI application
│   ├── app/
│   │   ├── api/                # Route handlers
│   │   │   ├── auth.py         # Register / Login / Me
│   │   │   ├── predictions.py  # Predict / History / Verify
│   │   │   ├── analytics.py    # Dashboard data
│   │   │   └── deps.py         # JWT dependency
│   │   ├── core/
│   │   │   ├── config.py       # Settings (pydantic-settings)
│   │   │   └── security.py     # JWT + bcrypt
│   │   ├── db/
│   │   │   └── database.py     # SQLAlchemy engine + session
│   │   ├── models/
│   │   │   └── models.py       # ORM: User, Prediction
│   │   ├── schemas/
│   │   │   └── schemas.py      # Pydantic v2 request/response models
│   │   ├── services/
│   │   │   ├── ml_service.py   # Model loading + inference + attribution
│   │   │   └── blockchain_service.py  # Web3 + Ganache integration
│   │   └── main.py             # App factory + lifespan
│   ├── init_db.py              # Create DB tables
│   ├── requirements.txt
│   └── Dockerfile
│
├── ml/                         # Machine learning pipeline
│   ├── generate_and_train.py   # Dataset gen + model training
│   ├── data/
│   │   └── credit_data.csv     # 15,000 synthetic samples
│   └── models/
│       ├── credit_score_regressor.pkl   # RandomForestRegressor (R²=0.91)
│       ├── credit_risk_classifier.pkl   # RandomForestClassifier (acc=86%)
│       ├── label_encoder.pkl
│       └── metadata.json
│
├── blockchain/
│   ├── contracts/
│   │   └── CreditScoreVerifier.sol     # Solidity smart contract
│   ├── scripts/
│   │   ├── deploy.py           # Compile + deploy to Ganache
│   │   └── verify.py           # CLI verification tool
│   └── artifacts/              # Generated ABI (after deploy)
│
├── frontend/                   # React application
│   ├── src/
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   ├── PredictPage.jsx         # Credit score input form
│   │   │   ├── ResultPage.jsx          # Score gauge + SHAP + blockchain
│   │   │   ├── HistoryPage.jsx         # Paginated prediction table
│   │   │   ├── AnalyticsPage.jsx       # Charts dashboard
│   │   │   └── BlockchainPage.jsx      # On-chain explorer + verify
│   │   ├── components/
│   │   │   ├── common/Layout.jsx       # Sidebar navigation
│   │   │   ├── charts/ScoreGauge.jsx   # SVG gauge chart
│   │   │   └── charts/ShapChart.jsx    # SHAP waterfall bar chart
│   │   ├── store/authStore.js          # Zustand + localStorage
│   │   └── utils/
│   │       ├── api.js                  # Axios client + interceptors
│   │       └── helpers.js
│   ├── Dockerfile
│   └── nginx.conf
│
├── docker-compose.yml          # Full stack: postgres + ganache + backend + frontend
└── README.md
```

---

## Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+
- PostgreSQL 14+ (or Docker)
- Git

---

### Option A — Docker (Recommended, one command)

```bash
git clone <repo-url> && cd credit-scoring-system

# Train ML models first
cd ml && pip install scikit-learn pandas numpy joblib && python generate_and_train.py && cd ..

# Copy env
cp .env.example .env

# Start everything
docker-compose up --build
```

- **Frontend**: http://localhost
- **API docs**: http://localhost:8000/docs
- **Ganache RPC**: http://localhost:8545

---

### Option B — Local Development

#### 1. ML Training

```bash
cd ml
pip install scikit-learn pandas numpy joblib
python generate_and_train.py
# → models saved to ml/models/
```

#### 2. PostgreSQL

```bash
# If using Docker for just the DB:
docker run -d --name credit_pg \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=credit_scoring \
  -p 5432:5432 postgres:16-alpine
```

#### 3. Backend

```bash
cd backend
python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env: set DATABASE_URL, SECRET_KEY

# Create tables
python init_db.py

# Start API server
uvicorn app.main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

#### 4. Blockchain (Optional — falls back to simulation mode)

```bash
# Install Ganache
npm install -g ganache
ganache --port 8545 --deterministic

# In a new terminal:
cd blockchain
pip install web3 py-solc-x
python scripts/deploy.py
# → Outputs CONTRACT_ADDRESS; paste into backend/.env
```

#### 5. Frontend

```bash
cd frontend
npm install
npm run dev
# → http://localhost:3000
```

---

## API Reference

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login → JWT token |
| GET  | `/api/auth/me` | Current user info |

### Predictions

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/predictions/predict` | Run AI prediction + blockchain store |
| GET  | `/api/predictions/history` | Paginated history |
| GET  | `/api/predictions/{id}` | Single prediction detail |
| GET  | `/api/predictions/{id}/verify-blockchain` | Re-verify on chain |

### Analytics

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/analytics/summary` | Dashboard aggregates |
| GET | `/api/analytics/model-info` | ML model metadata |

#### Sample Prediction Request

```bash
curl -X POST http://localhost:8000/api/predictions/predict \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "age": 35,
    "annual_income": 1800000,
    "employment_status": "employed",
    "loan_amount": 400000,
    "debt_to_income": 0.28,
    "credit_history_length": 10,
    "payment_history": 0.95,
    "num_open_accounts": 5,
    "num_credit_inquiries": 1,
    "credit_utilization": 0.22
  }'
```

#### Sample Response

```json
{
  "id": 1,
  "predicted_score": 762,
  "risk_category": "Low",
  "confidence": 0.91,
  "shap_explanations": [
    { "feature": "payment_history", "impact": 48.2, "direction": "positive", "description": "On-time payment track record" },
    { "feature": "credit_utilization", "impact": -12.4, "direction": "negative", "description": "Credit utilization rate" }
  ],
  "blockchain": {
    "tx_hash": "0xabc123...",
    "block_number": 42,
    "prediction_hash": "sha256hexstring...",
    "verified": true,
    "network": "Ganache (local)"
  }
}
```

---

## Machine Learning Details

### Dataset
- **15,000 synthetic samples** generated with realistic financial correlations
- Features: age, annual income, employment status, loan amount, debt-to-income, credit history length, payment history, open accounts, credit inquiries, credit utilization
- Labels: credit score (300–900) + risk category (Low/Medium/High)

### Models
- **Regressor**: `RandomForestRegressor(n_estimators=200, max_depth=15)` → MAE=21.5, RMSE=27.1, **R²=0.91**
- **Classifier**: `RandomForestClassifier(n_estimators=200, max_depth=15)` → **Accuracy=86.3%**

### Feature Attribution
SHAP-style approximation using feature importance × normalized deviation from baseline, providing directional impact scores for each feature per prediction.

---

## Blockchain Architecture

### Smart Contract: `CreditScoreVerifier.sol`

```solidity
// Store a prediction hash on-chain
function storePrediction(string _predictionHash, uint256 _score, string _riskCategory) external

// Retrieve stored record
function getPrediction(string _predictionHash) external view returns (...)

// Check existence
function predictionExists(string _predictionHash) external view returns (bool)
```

### Flow
1. Backend computes `SHA-256(input_features + score + risk_category)`
2. Calls `storePrediction()` on `CreditScoreVerifier.sol` via Web3.py
3. Returns `tx_hash` + `block_number` to the frontend
4. User can re-verify at any time via `/api/predictions/{id}/verify-blockchain`

> **Simulation Mode**: If Ganache is unavailable, the service returns a deterministic mock TX hash so the rest of the app works without blockchain setup.

---

## Security

- **Passwords**: bcrypt hashed (passlib)
- **Auth**: JWT (HS256) with 24h expiry
- **Input validation**: Pydantic v2 with field-level constraints
- **SQL injection**: SQLAlchemy ORM (parameterized queries)
- **CORS**: Configurable origins list
- **Rate limiting**: Add via `slowapi` in production

---

## Environment Variables

```env
# Database
DATABASE_URL=postgresql://postgres:password@localhost:5432/credit_scoring

# JWT
SECRET_KEY=minimum-32-character-secret-key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440

# Blockchain
GANACHE_URL=http://localhost:8545
CONTRACT_ADDRESS=0x...         # from deploy.py output
DEPLOYER_PRIVATE_KEY=0x...     # from Ganache accounts

# ML
ML_MODELS_PATH=../ml/models

# App
APP_ENV=development
CORS_ORIGINS=http://localhost:3000
```

---

## Frontend Pages

| Page | Route | Description |
|------|-------|-------------|
| Login | `/login` | JWT authentication |
| Register | `/register` | Account creation |
| Predict | `/predict` | 10-field financial form with Demo Fill |
| Result | `/result/:id` | Score gauge, SHAP waterfall, blockchain proof |
| History | `/history` | Filterable prediction table with score bars |
| Analytics | `/analytics` | Score trend, risk donut, feature radar, model metrics |
| Blockchain | `/blockchain` | Explorer, verify by ID, smart contract info |

---

## Skills Demonstrated

- **Machine Learning**: Random Forest regression & classification, feature engineering, model evaluation (MAE/RMSE/R²/accuracy), model serialization
- **Explainable AI**: SHAP-style feature attribution with directional impact analysis
- **FastAPI**: Async lifespan, Pydantic v2, OAuth2, dependency injection, error handling, structured logging
- **PostgreSQL**: SQLAlchemy ORM, relationships, JSON columns, migrations via init script
- **Blockchain**: Solidity smart contract, Web3.py integration, on-chain hash storage, TX verification
- **React**: Hooks, Context/Zustand, React Router v6, Recharts, protected routes, form validation
- **DevOps**: Multi-stage Docker builds, docker-compose orchestration, Nginx reverse proxy, health checks

---

## License

MIT — free to use for portfolio, learning, and commercial projects.
