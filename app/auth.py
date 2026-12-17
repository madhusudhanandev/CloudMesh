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

load_dotenv()

JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "")
if len(JWT_SECRET_KEY) < 32 or JWT_SECRET_KEY.startswith("change-me"):
    raise RuntimeError(
        "JWT_SECRET_KEY must be set to a random value of at least 32 characters "
        "(for example: openssl rand -hex 32). Refusing to start with a weak or default key."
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


bearer_scheme = HTTPBearer()


def get_current_username(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
) -> str:
    """FastAPI dependency: protects inventory routes with the JWT from /verify-otp."""
    try:
        payload = decode_access_token(credentials.credentials)
    except jwt.PyJWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )
    username = payload.get("sub")
    if username is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload",
        )
    return username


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
    # Stands in for an SMS/email gateway: the "delivered" code is printed here.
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
