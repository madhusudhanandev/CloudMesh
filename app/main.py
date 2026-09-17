from fastapi import FastAPI

from . import models
from .database import engine
from .routes import auth as auth_routes
from .routes import inventory as inventory_routes

models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="CloudMesh Inventory Service",
    description="Phase 2 application service for the CloudMesh hybrid cloud project.",
    version="0.1.0",
)

app.include_router(auth_routes.router)
app.include_router(inventory_routes.router)


@app.get("/health", tags=["health"])
def health_check():
    return {"status": "ok"}
