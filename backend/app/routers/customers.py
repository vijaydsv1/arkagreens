from fastapi import APIRouter, Depends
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
