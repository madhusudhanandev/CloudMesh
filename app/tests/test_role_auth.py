import contextlib
import io
import os
import re
import subprocess
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

import jwt
from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from pydantic import ValidationError

os.environ.setdefault("JWT_SECRET_KEY", "unit-test-key-that-is-not-used-outside-tests")

from app import auth, models, schemas
from app.migrations.add_user_role import upgrade
from app.routes import admin as admin_routes
from app.routes import auth as auth_routes
from app.routes import inventory as inventory_routes


class RoleAuthorizationTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        models.Base.metadata.create_all(self.engine)
        self.Session = sessionmaker(bind=self.engine, expire_on_commit=False)
        self.db = self.Session()

    def tearDown(self):
        self.db.close()
        models.Base.metadata.drop_all(self.engine)
        self.engine.dispose()

    def add_user(self, username="member", role="user"):
        user = models.User(
            username=username,
            email=f"{username}@example.com",
            hashed_password=auth.hash_password("correct-horse"),
            role=role,
        )
        self.db.add(user)
        self.db.commit()
        return user

    @staticmethod
    def credentials(token):
        return HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)

    def test_known_default_jwt_secret_fails_closed(self):
        test_env = os.environ.copy()
        test_env["JWT_SECRET_KEY"] = "change-me"
        result = subprocess.run(
            [sys.executable, "-c", "import app.auth"],
            env=test_env,
            capture_output=True,
            text=True,
        )
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("at least 32 characters", result.stderr)

    def test_registration_always_creates_regular_user_and_rejects_role_input(self):
        payload = schemas.UserCreate(username="new", email="new@example.com", password="123456")
        user = auth_routes.register(payload, self.db)
        self.assertEqual(user.role, "user")
        with self.assertRaises(ValidationError):
            schemas.UserCreate.model_validate({
                "username": "attacker",
                "email": "attacker@example.com",
                "password": "123456",
                "role": "admin",
            })

    def test_existing_credentials_still_complete_otp_and_me_returns_database_role(self):
        user = self.add_user()
        output = io.StringIO()
        with contextlib.redirect_stdout(output):
            challenge = auth_routes.login(schemas.LoginRequest(username=user.username, password="correct-horse"), self.db)
        code = re.search(r"OTP for 'member': (\d{6})", output.getvalue()).group(1)
        token_response = auth_routes.verify_otp(schemas.OTPVerifyRequest(otp_token=challenge.otp_token, otp_code=code))
        payload = auth.decode_access_token(token_response.access_token)
        self.assertEqual(payload["sub"], user.username)
        self.assertNotIn("role", payload)
        current = auth.get_current_user(self.credentials(token_response.access_token), self.db)
        self.assertEqual(auth_routes.read_current_user(current).role, "user")

    def test_missing_invalid_and_expired_credentials_return_401(self):
        user = self.add_user()
        with self.assertRaises(HTTPException) as missing:
            auth.get_current_user(None, self.db)
        self.assertEqual(missing.exception.status_code, 401)
        with self.assertRaises(HTTPException) as invalid:
            auth.get_current_user(self.credentials("not-a-jwt"), self.db)
        self.assertEqual(invalid.exception.status_code, 401)
        expired = jwt.encode(
            {"sub": user.username, "exp": datetime.now(timezone.utc) - timedelta(seconds=1)},
            auth.JWT_SECRET_KEY,
            algorithm=auth.JWT_ALGORITHM,
        )
        with self.assertRaises(HTTPException) as result:
            auth.get_current_user(self.credentials(expired), self.db)
        self.assertEqual(result.exception.status_code, 401)

    def test_regular_user_denied_and_admin_allowed_on_operations_api(self):
        regular = self.add_user("regular", "user")
        with self.assertRaises(HTTPException) as denied:
            auth.get_current_admin(regular)
        self.assertEqual(denied.exception.status_code, 403)
        admin = self.add_user("operator", "admin")
        authorized = auth.get_current_admin(admin)
        self.assertEqual(admin_routes.operations_access(authorized)["status"], "authorized")

    def test_existing_inventory_crud_remains_available_to_regular_user(self):
        user = self.add_user()
        item_in = schemas.InventoryItemCreate(name="Router", category="Network", price=24.5, quantity=3)
        created = inventory_routes.create_item(item_in, self.db, user.username)
        self.assertEqual(inventory_routes.list_items(self.db, user.username)[0].id, created.id)
        updated = inventory_routes.update_item(
            created.id,
            schemas.InventoryItemUpdate(name="Router", category="Network", price=26, quantity=5),
            self.db,
            user.username,
        )
        self.assertEqual(updated.quantity, 5)
        inventory_routes.delete_item(created.id, self.db, user.username)
        self.assertEqual(inventory_routes.list_items(self.db, user.username), [])

    def test_migration_preserves_existing_user_and_inventory_rows(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "legacy.db"
            legacy_engine = create_engine(f"sqlite:///{path}")
            existing_hash = auth.hash_password("legacy-password")
            with legacy_engine.begin() as connection:
                connection.execute(text("CREATE TABLE users (id INTEGER PRIMARY KEY, username VARCHAR NOT NULL, email VARCHAR NOT NULL, hashed_password VARCHAR NOT NULL)"))
                connection.execute(text("CREATE TABLE inventory_items (id INTEGER PRIMARY KEY, name VARCHAR NOT NULL, category VARCHAR NOT NULL, price FLOAT NOT NULL, quantity INTEGER NOT NULL)"))
                connection.execute(text("INSERT INTO users VALUES (7, 'kept', 'kept@example.com', :password)"), {"password": existing_hash})
                connection.execute(text("INSERT INTO inventory_items VALUES (11, 'Kept item', 'Existing', 2.5, 9)"))
            self.assertTrue(upgrade(legacy_engine))
            self.assertFalse(upgrade(legacy_engine))
            TestSession = sessionmaker(bind=legacy_engine, expire_on_commit=False)
            with TestSession() as legacy_db:
                account = legacy_db.query(models.User).filter_by(id=7).one()
                item = legacy_db.query(models.InventoryItem).filter_by(id=11).one()
                self.assertEqual((account.username, account.role, item.name, item.quantity), ("kept", "user", "Kept item", 9))
                self.assertTrue(auth.verify_password("legacy-password", account.hashed_password))
                output = io.StringIO()
                with contextlib.redirect_stdout(output):
                    challenge = auth_routes.login(schemas.LoginRequest(username="kept", password="legacy-password"), legacy_db)
                code = re.search(r"OTP for 'kept': (\d{6})", output.getvalue()).group(1)
                verified = auth_routes.verify_otp(schemas.OTPVerifyRequest(otp_token=challenge.otp_token, otp_code=code))
                self.assertEqual(auth.decode_access_token(verified.access_token)["sub"], "kept")
            legacy_engine.dispose()


if __name__ == "__main__":
    unittest.main()
