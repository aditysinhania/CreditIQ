#!/usr/bin/env bash
# Render build: install deps + train ML models if missing
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "==> Installing Python dependencies"
pip install -r backend/requirements.txt

echo "==> Training ML models (if needed)"
REGRESSOR="$ROOT/ml/models/credit_score_regressor.pkl"
if [ ! -f "$REGRESSOR" ]; then
  cd "$ROOT/ml"
  python generate_and_train.py
  cd "$ROOT"
else
  echo "    Models already present — skipping train"
fi

echo "==> Build complete"
