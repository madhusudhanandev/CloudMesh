import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

load_dotenv()

DATABASE_URL = os.environ["DATABASE_URL"]

connect_args = {}

if DATABASE_URL.startswith("cockroachdb://"):
    connect_args = {
        "sslmode": "verify-full",
        "sslrootcert": "/cockroach-certs/ca.crt",
        "sslcert": "/cockroach-certs/client.cloudmesh_app.crt",
        "sslkey": "/cockroach-certs/client.cloudmesh_app.key",
    }

engine = create_engine(
    DATABASE_URL,
    connect_args=connect_args,
    pool_pre_ping=True,
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
