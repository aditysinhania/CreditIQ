"""SQLAlchemy database setup. Reads DATABASE_URL from environment via settings."""
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase

from app.core.config import settings


def _database_url() -> str:
    url = settings.DATABASE_URL
    # Safety net if URL bypassed validators
    if url.startswith("postgres://"):
        url = "postgresql://" + url[len("postgres://") :]
    return url


engine = create_engine(
    _database_url(),
    pool_pre_ping=True,
    pool_recycle=300,
    echo=False,
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
