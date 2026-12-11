from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import auth, models, schemas
from app.database import get_db

router = APIRouter(prefix="/api/customers", tags=["customers"])


@router.get("/me/orders", response_model=list[schemas.OrderDetailRead])
def my_orders(
    db: Session = Depends(get_db),
    user: models.User = Depends(auth.get_current_user),
):
    orders = db.scalars(
        select(models.Order)
        .where(models.Order.user_id == user.id)
        .order_by(models.Order.created_at.desc())
    ).all()
    return orders


@router.patch("/me", response_model=schemas.UserRead)
def update_profile(
    payload: schemas.ProfileUpdate,
    db: Session = Depends(get_db),
    user: models.User = Depends(auth.get_current_user),
):
    user.name = payload.name
    db.commit()
    db.refresh(user)
    return user


@router.post("/me/change-password", status_code=204)
def change_my_password(
    payload: schemas.ChangePasswordPayload,
    db: Session = Depends(get_db),
    user: models.User = Depends(auth.get_current_user),
):
    if not auth.verify_password(payload.current_password, user.password_hash):
        raise HTTPException(status_code=401, detail="Current password is incorrect")
    user.password_hash = auth.hash_password(payload.new_password)
    db.commit()
