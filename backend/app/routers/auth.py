import os

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import auth, models, schemas
from app.database import get_db

router = APIRouter(prefix="/api/auth", tags=["auth"])

# Secure defaults to off for local http:// dev, same-site defaults to "lax"
# since the common deployment puts the API on a subdomain of the frontend
# (e.g. api.example.com + example.com). If the frontend and API end up on
# unrelated domains, set COOKIE_SAMESITE=none (which also requires
# COOKIE_SECURE=true -- browsers reject SameSite=None without Secure).
COOKIE_KWARGS = {
    "httponly": True,
    "samesite": os.getenv("COOKIE_SAMESITE", "lax"),
    "secure": os.getenv("COOKIE_SECURE", "false").strip().lower() == "true",
    "max_age": auth.TOKEN_TTL_DAYS * 24 * 60 * 60,
    "path": "/",
}


def _set_session_cookie(response: Response, user: models.User) -> None:
    token = auth.create_access_token(user)
    response.set_cookie(auth.COOKIE_NAME, token, **COOKIE_KWARGS)


@router.post("/signup", response_model=schemas.UserRead, status_code=201)
def signup(payload: schemas.UserSignup, response: Response, db: Session = Depends(get_db)):
    existing = db.scalar(select(models.User).where(models.User.email == payload.email))
    if existing:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    # role is never accepted from the client -- signup can only ever create
    # a customer. The single admin account is seeded separately from env vars.
    user = models.User(
        name=payload.name,
        email=payload.email,
        password_hash=auth.hash_password(payload.password),
        role="customer",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    _set_session_cookie(response, user)
    return user


@router.post("/login", response_model=schemas.UserRead)
def login(payload: schemas.UserLogin, response: Response, db: Session = Depends(get_db)):
    user = db.scalar(select(models.User).where(models.User.email == payload.email))
    if not user or not auth.verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Incorrect email or password")

    _set_session_cookie(response, user)
    return user


@router.post("/logout", status_code=204)
def logout(response: Response):
    response.delete_cookie(auth.COOKIE_NAME, path="/")


@router.get("/me", response_model=schemas.UserRead)
def me(user: models.User = Depends(auth.get_current_user)):
    return user
