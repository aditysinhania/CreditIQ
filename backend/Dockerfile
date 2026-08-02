# Build context must be the repository root:
#   docker build -f backend/Dockerfile .
FROM python:3.11-slim

WORKDIR /app

# System deps
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential libpq-dev curl && \
    rm -rf /var/lib/apt/lists/*

# Python deps
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# App source
COPY backend/ .

# ML pipeline — train during image build so .pkl files are present
COPY ml/ /ml/
WORKDIR /ml
RUN python generate_and_train.py

WORKDIR /app
ENV ML_MODELS_PATH=/ml/models
ENV PORT=8000

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=10s --start-period=40s \
  CMD curl -f http://127.0.0.1:${PORT:-8000}/health || exit 1

# Bind 0.0.0.0 and honor PORT (Render / Compose). Single worker for free-tier memory.
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --workers 1"]
