import os
import random
import string
import time
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from dotenv import load_dotenv
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from . import models
from .database import get_db

load_dotenv()

JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")
if not JWT_SECRET_KEY or JWT_SECRET_KEY == "change-me" or len(JWT_SECRET_KEY) < 32:
    raise RuntimeError(
        "JWT_SECRET_KEY must be explicitly configured with at least 32 characters; "
        "the built-in fallback is not secure."
    )
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))
OTP_EXPIRE_MINUTES = int(os.getenv("OTP_EXPIRE_MINUTES", "5"))


# ---------- Password hashing (bcrypt) ----------

def hash_password(plain_password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(plain_password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))


# ---------- JWT ----------

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)


def decode_access_token(token: str) -> dict:
    return jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])


bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> models.User:
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        payload = decode_access_token(credentials.credentials)
    except jwt.PyJWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        ) from None
    username = payload.get("sub")
    if not isinstance(username, str) or not username:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload",
            headers={"WWW-Authenticate": "Bearer"},
        )
    user = db.query(models.User).filter(models.User.username == username).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account no longer exists",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


def get_current_username(user: models.User = Depends(get_current_user)) -> str:
    """Compatibility dependency used by the existing inventory routes."""
    return user.username


def get_current_admin(user: models.User = Depends(get_current_user)) -> models.User:
    if user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")
    return user


# ---------- Simulated OTP / MFA ----------
# In-memory only, by design: this is a classroom simulation of an MFA step,
# not a real SMS/email delivery channel. Restarting the server clears it.
_otp_store: dict[str, dict] = {}


def generate_otp(username: str) -> tuple[str, str]:
    otp_token = "".join(random.choices(string.ascii_letters + string.digits, k=24))
    otp_code = f"{random.randint(0, 999999):06d}"
    _otp_store[otp_token] = {
        "username": username,
        "otp_code": otp_code,
        "expires_at": time.time() + OTP_EXPIRE_MINUTES * 60,
    }
    print(f"[SIMULATED MFA] OTP for '{username}': {otp_code}")
    return otp_token, otp_code


def verify_otp(otp_token: str, otp_code: str) -> str:
    record = _otp_store.get(otp_token)
    if record is None:
        raise ValueError("Invalid or already-used OTP token")
    if time.time() > record["expires_at"]:
        del _otp_store[otp_token]
        raise ValueError("OTP has expired")
    if record["otp_code"] != otp_code:
        raise ValueError("Incorrect OTP code")
    del _otp_store[otp_token]
    return record["username"]
