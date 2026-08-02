"""Application configuration via pydantic-settings."""
from typing import List, Optional

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        case_sensitive=True,
        extra="ignore",
    )

    # App
    APP_NAME: str = "Credit Scoring System"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True
    APP_ENV: str = "development"

    # Database (set DATABASE_URL in production — Neon / Render / Docker)
    DATABASE_URL: str = "postgresql://postgres:password@localhost:5432/credit_scoring"

    # JWT — SECRET_KEY required; JWT_SECRET accepted as alias
    SECRET_KEY: str = "dev-secret-key-change-in-production-minimum-32-chars"
    JWT_SECRET: Optional[str] = None
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 24 hours

    # Blockchain (optional — falls back to simulation if unreachable)
    GANACHE_URL: str = "http://localhost:8545"
    DEPLOYER_PRIVATE_KEY: str = ""
    CONTRACT_ADDRESS: str = ""

    # ML
    ML_MODELS_PATH: str = "../ml/models"

    # CORS — comma-separated list plus optional FRONTEND_URL (Vercel)
    CORS_ORIGINS: str = "http://localhost:3000,http://localhost:5173"
    FRONTEND_URL: str = ""

    @model_validator(mode="before")
    @classmethod
    def alias_jwt_secret(cls, data):
        if isinstance(data, dict):
            jwt_secret = data.get("JWT_SECRET")
            secret_key = data.get("SECRET_KEY")
            if jwt_secret and (
                not secret_key
                or secret_key == "dev-secret-key-change-in-production-minimum-32-chars"
            ):
                data["SECRET_KEY"] = jwt_secret
        return data

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def normalize_database_url(cls, v: str) -> str:
        """Neon / Heroku-style postgres:// → SQLAlchemy postgresql://"""
        if isinstance(v, str) and v.startswith("postgres://"):
            return "postgresql://" + v[len("postgres://") :]
        return v

    @property
    def cors_origins_list(self) -> List[str]:
        origins = [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]
        frontend = (self.FRONTEND_URL or "").strip().rstrip("/")
        if frontend and frontend not in origins:
            origins.append(frontend)
        # Always allow local Vite/React during development
        for local in ("http://localhost:3000", "http://localhost:5173", "http://127.0.0.1:3000"):
            if local not in origins:
                origins.append(local)
        return origins


settings = Settings()
