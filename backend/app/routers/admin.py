from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app import auth, models, schemas
from app.database import get_db
from app.routers.products import _to_read

router = APIRouter(prefix="/api/admin", tags=["admin"], dependencies=[Depends(auth.require_admin)])

LOW_STOCK_THRESHOLD = 10


@router.get("/products", response_model=list[schemas.ProductRead])
def list_all_products(db: Session = Depends(get_db)):
    # Unlike the public GET /api/products, this includes inactive/hidden
    # products so the admin can find and re-enable them.
    products = db.scalars(select(models.Product).order_by(models.Product.name)).all()
    return [_to_read(p) for p in products]


@router.get("/orders", response_model=list[schemas.OrderDetailRead])
def list_orders(db: Session = Depends(get_db)):
    orders = db.scalars(
        select(models.Order).order_by(models.Order.created_at.desc())
    ).all()
    return orders


@router.patch("/orders/{order_id}", response_model=schemas.OrderDetailRead)
def update_order_status(
    order_id: int, payload: schemas.OrderStatusUpdate, db: Session = Depends(get_db)
):
    order = db.get(models.Order, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    order.fulfillment_status = payload.fulfillment_status
    db.commit()
    db.refresh(order)
    return order


@router.get("/stats", response_model=schemas.AdminStats)
def stats(db: Session = Depends(get_db)):
    total_orders = db.scalar(select(func.count(models.Order.id))) or 0
    new_orders = (
        db.scalar(select(func.count(models.Order.id)).where(models.Order.fulfillment_status == "new"))
        or 0
    )
    total_products = db.scalar(select(func.count(models.Product.id))) or 0
    low_stock_products = (
        db.scalar(
            select(func.count(models.Product.id)).where(
                models.Product.stock_quantity <= LOW_STOCK_THRESHOLD,
                models.Product.is_active.is_(True),
            )
        )
        or 0
    )
    return schemas.AdminStats(
        total_orders=total_orders,
        new_orders=new_orders,
        total_products=total_products,
        low_stock_products=low_stock_products,
    )
