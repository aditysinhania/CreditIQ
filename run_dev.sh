#!/usr/bin/env bash
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
echo "=== CreditIQ — Development Startup ==="

# 1. ML models
echo "[1/4] Checking ML models..."
if [ ! -f "$ROOT/ml/models/credit_score_regressor.pkl" ]; then
  echo "  Training models..."
  cd "$ROOT/ml" && python generate_and_train.py
fi
echo "  ML models ready ✓"

# 2. Backend
echo "[2/4] Starting FastAPI backend on :8000..."
cd "$ROOT/backend"
[ ! -d venv ] && python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt -q
python init_db.py
uvicorn app.main:app --reload --port 8000 &
BACKEND_PID=$!
echo "  Backend PID=$BACKEND_PID ✓"

# 3. Frontend
echo "[3/4] Starting React frontend on :3000..."
cd "$ROOT/frontend"
[ ! -d node_modules ] && npm install
npm run dev &
FRONTEND_PID=$!
echo "  Frontend PID=$FRONTEND_PID ✓"

echo ""
echo "[4/4] All services started!"
echo "  Frontend : http://localhost:3000"
echo "  API      : http://localhost:8000"
echo "  API Docs : http://localhost:8000/docs"
echo ""
echo "Press Ctrl+C to stop all services"

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo 'Stopped.'" INT
wait
