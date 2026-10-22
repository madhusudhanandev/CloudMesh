#!/usr/bin/env python3
"""
CloudMesh SQLite to PostgreSQL Migration Script
Migrates existing SQLite inventory and user records into PostgreSQL
preserving original IDs and schema relationships.
"""

import argparse
import os
import sqlite3
import sys
from dotenv import load_dotenv
from sqlalchemy import create_engine, text

load_dotenv()


def migrate(sqlite_path: str, pg_url: str):
    if not os.path.isfile(sqlite_path):
        print(f"[INFO] No SQLite database found at '{sqlite_path}'.")
        print("[INFO] Automatic schema initialization is sufficient; no data migration needed.")
        return 0

    if not pg_url or not pg_url.startswith("postgres"):
        print("[ERROR] A valid PostgreSQL connection URL is required via --pg-url or DATABASE_URL.")
        return 1

    # Normalize legacy postgres:// to postgresql://
    if pg_url.startswith("postgres://"):
        pg_url = pg_url.replace("postgres://", "postgresql://", 1)

    print(f"[INFO] Connecting to SQLite at '{sqlite_path}'...")
    sqlite_conn = sqlite3.connect(sqlite_path)
    sqlite_conn.row_factory = sqlite3.Row
    sqlite_cursor = sqlite_conn.cursor()

    print("[INFO] Connecting to PostgreSQL...")
    pg_engine = create_engine(pg_url, pool_pre_ping=True)

    with pg_engine.begin() as pg_conn:
        # Ensure target schema exists
        from app.models import Base
        Base.metadata.create_all(bind=pg_conn)

        # 1. Migrate Users
        try:
            sqlite_cursor.execute("SELECT id, username, email, hashed_password FROM users")
            users = sqlite_cursor.fetchall()
            print(f"[INFO] Found {len(users)} user record(s) in SQLite.")

            migrated_users = 0
            for u in users:
                res = pg_conn.execute(
                    text(
                        """
                        INSERT INTO users (id, username, email, hashed_password)
                        VALUES (:id, :username, :email, :hashed_password)
                        ON CONFLICT (id) DO NOTHING
                        """
                    ),
                    {
                        "id": u["id"],
                        "username": u["username"],
                        "email": u["email"],
                        "hashed_password": u["hashed_password"],
                    },
                )
                if res.rowcount > 0:
                    migrated_users += 1

            # Update PostgreSQL sequence for users.id
            pg_conn.execute(
                text("SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE(MAX(id), 1)) FROM users")
            )
            print(f"[SUCCESS] Migrated {migrated_users} new user record(s) to PostgreSQL.")
        except sqlite3.OperationalError as e:
            print(f"[INFO] No 'users' table in SQLite ({e}); skipping users.")

        # 2. Migrate Inventory Items
        try:
            sqlite_cursor.execute("SELECT id, name, category, price, quantity FROM inventory_items")
            items = sqlite_cursor.fetchall()
            print(f"[INFO] Found {len(items)} inventory record(s) in SQLite.")

            migrated_items = 0
            for item in items:
                res = pg_conn.execute(
                    text(
                        """
                        INSERT INTO inventory_items (id, name, category, price, quantity)
                        VALUES (:id, :name, :category, :price, :quantity)
                        ON CONFLICT (id) DO NOTHING
                        """
                    ),
                    {
                        "id": item["id"],
                        "name": item["name"],
                        "category": item["category"],
                        "price": item["price"],
                        "quantity": item["quantity"],
                    },
                )
                if res.rowcount > 0:
                    migrated_items += 1

            # Update PostgreSQL sequence for inventory_items.id
            pg_conn.execute(
                text("SELECT setval(pg_get_serial_sequence('inventory_items', 'id'), COALESCE(MAX(id), 1)) FROM inventory_items")
            )
            print(f"[SUCCESS] Migrated {migrated_items} new inventory record(s) to PostgreSQL.")
        except sqlite3.OperationalError as e:
            print(f"[INFO] No 'inventory_items' table in SQLite ({e}); skipping inventory items.")

    sqlite_conn.close()
    print("[SUCCESS] SQLite to PostgreSQL migration completed successfully.")
    return 0


def main():
    parser = argparse.ArgumentParser(description="Migrate SQLite data to PostgreSQL for CloudMesh")
    parser.add_argument(
        "--sqlite-path",
        default=os.getenv("SQLITE_PATH", "inventory.db"),
        help="Path to existing SQLite .db file (default: inventory.db)",
    )
    parser.add_argument(
        "--pg-url",
        default=os.getenv("DATABASE_URL"),
        help="Target PostgreSQL connection URL (defaults to DATABASE_URL environment variable)",
    )
    args = parser.parse_args()
    sys.exit(migrate(args.sqlite_path, args.pg_url))


if __name__ == "__main__":
    main()
