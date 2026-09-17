import os

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

load_dotenv()

# Swapping to CockroachDB later only requires changing DATABASE_URL
# (e.g. "cockroachdb://user@host:26257/dbname") plus installing the
# sqlalchemy-cockroachdb dialect. Nothing else in this file changes.
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./inventory.db")

# check_same_thread is only needed for SQLite; harmless to skip for other DBs.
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
