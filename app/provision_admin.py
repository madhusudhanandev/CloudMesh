"""Interactively promote one existing account to admin.

Run with: python -m app.provision_admin USERNAME
"""
import argparse
import sys

from sqlalchemy import inspect
from sqlalchemy.exc import OperationalError

from . import models
from .database import SessionLocal, engine


def main() -> int:
    parser = argparse.ArgumentParser(description="Promote an existing CloudMesh account to admin")
    parser.add_argument("username", help="username of the existing account to promote")
    args = parser.parse_args()

    if not inspect(engine).has_table("users") or "role" not in {
        column["name"] for column in inspect(engine).get_columns("users")
    }:
        parser.error("users.role is missing; apply the explicit role migration first")

    with SessionLocal() as db:
        try:
            user = db.query(models.User).filter(models.User.username == args.username).one_or_none()
        except OperationalError:
            parser.error("Could not read the configured user database")
        if user is None:
            parser.error("No existing account matches that username; no changes made")
        if user.role == "admin":
            print("Account is already an admin; no changes made.")
            return 0
        answer = input(f"Promote existing account '{user.username}' to admin? Type '{user.username}' to confirm: ")
        if answer != user.username:
            print("Confirmation did not match; no changes made.")
            return 1
        user.role = "admin"
        db.commit()
        print(f"Promoted existing account '{user.username}' to admin.")
        return 0


if __name__ == "__main__":
    sys.exit(main())
