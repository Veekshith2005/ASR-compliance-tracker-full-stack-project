"""
Database connection setup.

Uses SQLite by default (zero-config, perfect for MVP + a 3-weekend build).
To move to PostgreSQL later (recommended once you have >1 concurrent writer,
e.g. multiple teammates uploading evidence at once), just set the
DATABASE_URL environment variable, e.g.:

    export DATABASE_URL="postgresql://user:password@host:5432/asr_tracker"

No code changes needed elsewhere — SQLAlchemy handles both.
"""
import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./asr_tracker.db")

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
