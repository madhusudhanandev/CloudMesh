from fastapi import FastAPI
import os

from . import models
from .database import engine
from .routes import auth as auth_routes
from .routes import inventory as inventory_routes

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
