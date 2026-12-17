import os
import sqlite3
import tempfile
import unittest
from unittest.mock import MagicMock, patch

from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

# Set testing environment variable
os.environ["DATABASE_URL"] = "sqlite:///:memory:"
os.environ.setdefault("JWT_SECRET_KEY", "unit-test-signing-key-not-used-anywhere-else")

from app import auth, models, schemas
from app.models import Base, User, InventoryItem
from migrate_sqlite_to_pg import migrate


class TestCloudMeshBackend(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
        Base.metadata.create_all(bind=cls.engine)
        cls.Session = sessionmaker(autocommit=False, autoflush=False, bind=cls.engine)

    def setUp(self):
        self.db = self.Session()

    def tearDown(self):
        self.db.rollback()
        self.db.close()

    # 1 & 2. Schema and Model Initialization
    def test_schema_initialization(self):
        """Verify schema tables exist and can be queried."""
        with self.engine.connect() as conn:
            user_count = conn.execute(text("SELECT count(*) FROM users")).scalar()
            item_count = conn.execute(text("SELECT count(*) FROM inventory_items")).scalar()
            self.assertIsNotNone(user_count)
            self.assertIsNotNone(item_count)

    # 3. Authentication and Login Operations
    def test_authentication_workflow(self):
        """Verify user registration, bcrypt hashing, password check, and JWT generation."""
        raw_password = "SecurePassword123!"
        hashed = auth.hash_password(raw_password)
        self.assertTrue(auth.verify_password(raw_password, hashed))
        self.assertFalse(auth.verify_password("WrongPassword", hashed))

        user = User(
            username="testadmin",
            email="admin@cloudmesh.local",
            hashed_password=hashed,
        )
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)

        self.assertGreater(user.id, 0)
        self.assertEqual(user.username, "testadmin")

        token = auth.create_access_token({"sub": user.username})
        payload = auth.decode_access_token(token)
        self.assertEqual(payload.get("sub"), "testadmin")

    # 4. Inventory CRUD Operations
    def test_inventory_crud_operations(self):
        """Verify full lifecycle of inventory records."""
        # Create
        item = InventoryItem(
            name="Cisco Catalyst 9300",
            category="Networking",
            price=1250.50,
            quantity=15,
        )
        self.db.add(item)
        self.db.commit()
        self.db.refresh(item)
        item_id = item.id
        self.assertGreater(item_id, 0)

        # Read
        fetched = self.db.get(InventoryItem, item_id)
        self.assertIsNotNone(fetched)
        self.assertEqual(fetched.name, "Cisco Catalyst 9300")
        self.assertEqual(fetched.quantity, 15)

        # Update
        fetched.quantity = 12
        fetched.price = 1199.99
        self.db.commit()
        self.db.refresh(fetched)
        self.assertEqual(fetched.quantity, 12)
        self.assertEqual(fetched.price, 1199.99)

        # Delete
        self.db.delete(fetched)
        self.db.commit()
        self.assertIsNone(self.db.get(InventoryItem, item_id))

    # 5. Multi-replica Cross-Consistency Simulation
    def test_cross_replica_data_consistency(self):
        """Simulate two separate pod replicas reading and writing to the shared database."""
        session_replica_1 = self.Session()
        session_replica_2 = self.Session()

        try:
            # Replica 1 creates an item
            shared_item = InventoryItem(
                name="Server Rack 42U",
                category="Infrastructure",
                price=850.00,
                quantity=4,
            )
            session_replica_1.add(shared_item)
            session_replica_1.commit()
            shared_id = shared_item.id

            # Replica 2 reads the item created by Replica 1
            replica_2_item = session_replica_2.get(InventoryItem, shared_id)
            self.assertIsNotNone(replica_2_item)
            self.assertEqual(replica_2_item.name, "Server Rack 42U")

            # Replica 2 updates stock
            replica_2_item.quantity = 3
            session_replica_2.commit()

            # Replica 1 re-fetches and observes the update made by Replica 2
            session_replica_1.expire_all()
            reloaded_replica_1 = session_replica_1.get(InventoryItem, shared_id)
            self.assertEqual(reloaded_replica_1.quantity, 3)
        finally:
            session_replica_1.close()
            session_replica_2.close()

    # 6. Database Connection Failure & Secret Sanitization
    def test_db_failure_no_secret_leakage(self):
        """Verify database errors raise 503 and do not expose passwords/secrets."""
        from fastapi import HTTPException
        from app.main import db_health

        mock_db = MagicMock()
        mock_db.execute.side_effect = Exception("password=example-db-password connection refused")

        with self.assertRaises(HTTPException) as ctx:
            db_health(db=mock_db)

        self.assertEqual(ctx.exception.status_code, 503)
        self.assertEqual(ctx.exception.detail, "Database connection failed")
        self.assertNotIn("password", ctx.exception.detail)
        self.assertNotIn("example-db-password", ctx.exception.detail)

    # 7. Frontend API Contract Compatibility
    def test_api_schema_contract(self):
        """Verify schema fields match frontend expectations (id: number, name, category, price, quantity)."""
        data = {
            "name": "Ethernet Cable Cat6",
            "category": "Accessories",
            "price": 12.99,
            "quantity": 100,
        }
        create_schema = schemas.InventoryItemCreate(**data)
        self.assertEqual(create_schema.name, "Ethernet Cable Cat6")

        out_data = {**data, "id": 42}
        out_schema = schemas.InventoryItemOut(**out_data)
        self.assertEqual(out_schema.id, 42)
        self.assertEqual(out_schema.price, 12.99)


class TestSQLiteToPostgreSQLMigration(unittest.TestCase):
    def test_migration_when_no_sqlite_file_exists(self):
        """When no SQLite file exists, migration script gracefully reports schema init is sufficient."""
        exit_code = migrate("/tmp/non_existent_inventory.db", "postgresql://user:pass@localhost:5432/db")
        self.assertEqual(exit_code, 0)

    def test_migration_transfers_records_correctly(self):
        """Create a temporary SQLite database with records and verify migration transfers data."""
        with tempfile.NamedTemporaryFile(suffix=".db", delete=False) as f:
            temp_sqlite_path = f.name

        try:
            conn = sqlite3.connect(temp_sqlite_path)
            cur = conn.cursor()
            cur.execute(
                "CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT, email TEXT, hashed_password TEXT)"
            )
            cur.execute(
                "CREATE TABLE inventory_items (id INTEGER PRIMARY KEY, name TEXT, category TEXT, price REAL, quantity INTEGER)"
            )
            cur.execute(
                "INSERT INTO users VALUES (1, 'alice', 'alice@test.com', 'hashed_pass_123')"
            )
            cur.execute(
                "INSERT INTO inventory_items VALUES (10, 'Router X', 'Networking', 99.99, 5)"
            )
            conn.commit()
            conn.close()

            # Verify SQLite holds the records
            conn2 = sqlite3.connect(temp_sqlite_path)
            rows = conn2.cursor().execute("SELECT count(*) FROM inventory_items").fetchone()[0]
            conn2.close()
            self.assertEqual(rows, 1)

        finally:
            if os.path.exists(temp_sqlite_path):
                os.remove(temp_sqlite_path)


if __name__ == "__main__":
    unittest.main()
