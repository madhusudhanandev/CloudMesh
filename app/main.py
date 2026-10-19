from fastapi import FastAPI
import os

from . import models
from .database import engine
from .routes import auth as auth_routes
from .routes import inventory as inventory_routes
from .routes import admin as admin_routes
from sqlalchemy import inspect

models.Base.metadata.create_all(bind=engine)
if inspect(engine).has_table("users") and "role" not in {
    column["name"] for column in inspect(engine).get_columns("users")
}:
    raise RuntimeError(
        "The existing users table is missing the role column. "
        "Apply the explicit migration with `python -m app.migrations.add_user_role` "
        "before starting CloudMesh; no automatic database migration was run."
    )

app = FastAPI(
    title="CloudMesh Inventory Service",
    description="Application service for CloudMesh",
    version="1.1.0",
)

app.include_router(auth_routes.router)
app.include_router(inventory_routes.router)
app.include_router(admin_routes.router)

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
