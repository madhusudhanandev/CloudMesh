from fastapi import FastAPI, HTTPException, Depends
import os

from . import models
from .database import get_db, engine
from .routes import auth as auth_routes
from .routes import inventory as inventory_routes

from sqlalchemy import text
from sqlalchemy.orm import Session

models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="CloudMesh Inventory Service",
    description="Application service for CloudMesh",
    version="1.1.0",
)

app.include_router(auth_routes.router)
app.include_router(inventory_routes.router)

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