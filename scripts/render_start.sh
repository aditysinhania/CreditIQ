#!/usr/bin/env bash
# Render start: bind 0.0.0.0 and honor $PORT
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/backend"

# Always point at repo ml/models (trained during build)
export ML_MODELS_PATH="$ROOT/ml/models"
export PORT="${PORT:-8000}"

# Single uvicorn process is appropriate for Render free tier memory limits
exec uvicorn app.main:app --host 0.0.0.0 --port "$PORT"
