import os
import secrets
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import Cookie, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import models
from app.database import get_db

COOKIE_NAME = "arka_session"
ALGORITHM = "HS256"
TOKEN_TTL_DAYS = 30

# A real deployment must set JWT_SECRET_KEY -- without it we fall back to a
# random secret generated at process start so auth still works locally, but
# every restart invalidates existing sessions (same graceful-placeholder
# convention as SMTP/Razorpay, just logged instead of silently degrading).
_env_secret = os.getenv("JWT_SECRET_KEY", "").strip()
if not _env_secret:
    print(
        "[auth] WARNING: JWT_SECRET_KEY is not set -- using a random secret "
        "for this process only. Sessions will not survive a server restart. "
        "Set JWT_SECRET_KEY in backend/.env before deploying."
    )
_SECRET_KEY = _env_secret or secrets.token_hex(32)


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))
    except ValueError:
        return False


def create_access_token(user: models.User) -> str:
    payload = {
        "sub": str(user.id),
        "role": user.role,
        "exp": datetime.now(timezone.utc) + timedelta(days=TOKEN_TTL_DAYS),
    }
    return jwt.encode(payload, _SECRET_KEY, algorithm=ALGORITHM)


def decode_access_token(token: str) -> dict | None:
    try:
        return jwt.decode(token, _SECRET_KEY, algorithms=[ALGORITHM])
    except jwt.PyJWTError:
        return None


def get_optional_user(
    arka_session: str | None = Cookie(default=None),
    db: Session = Depends(get_db),
) -> models.User | None:
    if not arka_session:
        return None
    payload = decode_access_token(arka_session)
    if not payload:
        return None
    user = db.get(models.User, int(payload["sub"]))
    return user


def get_current_user(
    user: models.User | None = Depends(get_optional_user),
) -> models.User:
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user


def require_admin(
    user: models.User = Depends(get_current_user),
) -> models.User:
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user


def ensure_admin_seeded(db: Session) -> None:
    existing_admin = db.scalar(select(models.User).where(models.User.role == "admin"))
    if existing_admin:
        return

    email = os.getenv("ADMIN_EMAIL", "").strip()
    password = os.getenv("ADMIN_PASSWORD", "").strip()
    if not email or not password:
        print(
            "[auth] WARNING: No admin account exists and ADMIN_EMAIL/ADMIN_PASSWORD "
            "are not set in backend/.env -- the admin panel has no way to log in yet."
        )
        return

    admin = models.User(
        email=email,
        password_hash=hash_password(password),
        name="Admin",
        role="admin",
    )
    db.add(admin)
    db.commit()
    print(f"[auth] Seeded admin account for {email}")
