"""
Credit Scoring System — FastAPI Application Entry Point
"""
import sys
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from loguru import logger

from app.core.config import settings
from app.db.database import Base, engine
from app.services.ml_service import ml_service
from app.api import auth, predictions, analytics

# ── Logging setup ────────────────────────────────────────────────
os.makedirs("logs", exist_ok=True)
logger.remove()
logger.add(sys.stderr, level="INFO", colorize=True,
           format="<green>{time:HH:mm:ss}</green> | <level>{level}</level> | {message}")
logger.add("logs/app.log", rotation="10 MB", retention="7 days", level="DEBUG")


# ── Startup / shutdown ───────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("🚀 Starting Credit Scoring System API")
    # Create DB tables
    Base.metadata.create_all(bind=engine)
    logger.info("✅ Database tables ensured")
    # Load ML models
    ml_service.load()
    logger.info("✅ ML models loaded")
    yield
    logger.info("👋 Shutting down")


# ── App factory ──────────────────────────────────────────────────
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description=(
        "AI-powered credit scoring with blockchain verification. "
        "Predict scores (300–900), get SHAP explanations, and verify predictions on Ganache."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# ── CORS ─────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Global exception handler ─────────────────────────────────────
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled error on {request.url}: {exc}")
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "An unexpected error occurred. Please try again."},
    )


# ── Routers ──────────────────────────────────────────────────────
app.include_router(auth.router,        prefix="/api")
app.include_router(predictions.router, prefix="/api")
app.include_router(analytics.router,   prefix="/api")


# ── Health check ─────────────────────────────────────────────────
@app.get("/health", tags=["Health"])
def health():
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "env": settings.APP_ENV,
    }


@app.get("/", tags=["Root"])
def root():
    return {
        "message": "Credit Scoring System API",
        "docs": "/docs",
        "health": "/health",
    }
