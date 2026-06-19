"""
Standalone script to create all database tables.
Run: python init_db.py
"""
import sys
sys.path.insert(0, ".")

from app.db.database import Base, engine
from app.models.models import User, Prediction  # noqa: F401 — register models

def main():
    print("Creating database tables...")
    Base.metadata.create_all(bind=engine)
    print("✅ All tables created successfully.")

if __name__ == "__main__":
    main()
