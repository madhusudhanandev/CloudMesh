"""Add a safe default role to existing user records without changing other data.

Run explicitly with: python -m app.migrations.add_user_role
"""
from sqlalchemy import inspect, text
from sqlalchemy.engine import Engine

from ..database import engine


def upgrade(target_engine: Engine) -> bool:
    """Add users.role if needed. Return whether a schema change was applied."""
    inspector = inspect(target_engine)
    if not inspector.has_table("users"):
        return False
    if "role" in {column["name"] for column in inspector.get_columns("users")}:
        return False
    with target_engine.begin() as connection:
        # Static identifiers only; the default is a fixed regular-user role.
        connection.execute(text("ALTER TABLE users ADD COLUMN role VARCHAR NOT NULL DEFAULT 'user'"))
    return True


def main() -> None:
    changed = upgrade(engine)
    if changed:
        print("Added users.role; existing accounts now have the safe 'user' role.")
    elif not inspect(engine).has_table("users"):
        print("No users table exists yet; no migration was needed.")
    else:
        print("users.role already exists; no migration was needed.")


if __name__ == "__main__":
    main()
