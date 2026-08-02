"""Application configuration via pydantic-settings."""
from typing import List, Optional

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_DEV_SECRET = "dev-secret-key-change-in-production-minimum-32-chars"
_DEV_DATABASE = "postgresql://postgres:password@localhost:5432/credit_scoring"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        # Prefer backend/.env when CWD is backend/; also allow repo-root .env
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    # App
    APP_NAME: str = "Credit Scoring System"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True
    APP_ENV: str = "development"

    # Database (required in production — Neon / Render)
    DATABASE_URL: str = _DEV_DATABASE

    # JWT — SECRET_KEY required; JWT_SECRET accepted as alias
    SECRET_KEY: str = _DEV_SECRET
    JWT_SECRET: Optional[str] = None
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 24 hours

    # Blockchain (optional — simulation when unreachable / unset)
    GANACHE_URL: str = "http://127.0.0.1:8545"
    DEPLOYER_PRIVATE_KEY: str = ""
    CONTRACT_ADDRESS: str = ""

    # ML
    ML_MODELS_PATH: str = "../ml/models"

    # CORS — comma-separated list plus optional FRONTEND_URL (Vercel)
    CORS_ORIGINS: str = "http://localhost:3000,http://localhost:5173,http://127.0.0.1:3000"
    FRONTEND_URL: str = ""

    @model_validator(mode="before")
    @classmethod
    def alias_jwt_secret(cls, data):
        if isinstance(data, dict):
            jwt_secret = data.get("JWT_SECRET")
            secret_key = data.get("SECRET_KEY")
            if jwt_secret and (not secret_key or secret_key == _DEV_SECRET):
                data["SECRET_KEY"] = jwt_secret
        return data

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def normalize_database_url(cls, v: str) -> str:
        """Neon / Heroku-style postgres:// → SQLAlchemy postgresql:// + Neon SSL."""
        if not isinstance(v, str):
            return v
        if v.startswith("postgres://"):
            v = "postgresql://" + v[len("postgres://") :]
        # Neon requires TLS; add if missing
        if "neon.tech" in v and "sslmode=" not in v:
            sep = "&" if "?" in v else "?"
            v = f"{v}{sep}sslmode=require"
        return v

    @model_validator(mode="after")
    def reject_insecure_production_defaults(self):
        if self.APP_ENV == "production":
            if (
                self.DATABASE_URL == _DEV_DATABASE
                or "@localhost" in self.DATABASE_URL
                or "@127.0.0.1" in self.DATABASE_URL
            ):
                raise ValueError(
                    "DATABASE_URL must be set to a remote PostgreSQL URL "
                    "(e.g. Neon) when APP_ENV=production. Localhost defaults are blocked."
                )
            if self.SECRET_KEY == _DEV_SECRET or len(self.SECRET_KEY) < 32:
                raise ValueError(
                    "SECRET_KEY must be a strong secret (32+ chars) when APP_ENV=production"
                )
            if not (self.FRONTEND_URL or "").strip():
                # Do not crash — first Render deploy often happens before Vercel exists.
                # Without FRONTEND_URL / CORS_ORIGINS, browsers will be blocked by CORS.
                import warnings
                warnings.warn(
                    "FRONTEND_URL is empty in production. Set it to your Vercel origin "
                    "or CORS_ORIGINS so the frontend can call this API.",
                    UserWarning,
                    stacklevel=2,
                )
        return self

    @property
    def is_production(self) -> bool:
        return self.APP_ENV == "production"

    @property
    def cors_origins_list(self) -> List[str]:
        origins = [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]
        frontend = (self.FRONTEND_URL or "").strip().rstrip("/")
        if frontend and frontend not in origins:
            origins.append(frontend)
        if not self.is_production:
            for local in (
                "http://localhost:3000",
                "http://localhost:5173",
                "http://127.0.0.1:3000",
                "http://127.0.0.1:5173",
            ):
                if local not in origins:
                    origins.append(local)
        return origins


settings = Settings()
