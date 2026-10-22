from fastapi import FastAPI, HTTPException, Depends
import os, time

from . import models
from .database import get_db, engine, DATABASE_URL
from .routes import auth as auth_routes
from .routes import inventory as inventory_routes

from sqlalchemy import text
from sqlalchemy.orm import Session
from sqlalchemy.exc import OperationalError

app = FastAPI(
    title="CloudMesh Inventory Service",
    description="Application service for CloudMesh",
    version="1.1.0",
)

app.include_router(auth_routes.router)
app.include_router(inventory_routes.router)

# Multi-replica safe schema initialization:
# Uses a bounded retry loop (30 attempts x 2s = 60s) for temporary database unavailability.
# Uses a PostgreSQL advisory lock so when multiple replicas start up concurrently,
# only one replica executes DDL at a time, avoiding concurrency catalog race conditions.
for attempt in range(30):
    try:
        with engine.connect() as conn:
            if not DATABASE_URL.startswith("sqlite"):
                conn.execute(text("SELECT pg_advisory_lock(721423)"))
                try:
                    models.Base.metadata.create_all(bind=conn)
                    conn.commit()
                finally:
                    conn.execute(text("SELECT pg_advisory_unlock(721423)"))
                    conn.commit()
            else:
                models.Base.metadata.create_all(bind=conn)
                conn.commit()
        break
    except OperationalError:
        if attempt == 29:
            raise
        time.sleep(2)

@app.get("/")
def home():
    return {
        "status": "ok",
        "service": "CloudMesh Inventory API",
        "node": os.getenv("NODE_NAME", "unknown")
    }

@app.get("/health", tags=["health"])
def health_check():
    return {"status": "ok"}

@app.get("/db-health")
def db_health(db: Session = Depends(get_db)):
    try:
        if DATABASE_URL.startswith("sqlite"):
            db.execute(text("SELECT 1"))
            return {
                "status": "connected",
                "database": "sqlite",
                "user": "local",
                "result": 1,
            }

        result = db.execute(
            text("SELECT current_database(), current_user, 1")
        ).fetchone()

        return {
            "status": "connected",
            "database": result[0],
            "user": result[1],
            "result": result[2],
        }
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=503,
            detail="Database connection failed",
        )
