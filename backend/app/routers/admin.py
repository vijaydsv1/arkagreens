from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app import auth, models, schemas
from app.database import get_db
from app.routers.products import _to_read
from app.routers.workshops import _to_read as _workshop_to_read

router = APIRouter(prefix="/api/admin", tags=["admin"], dependencies=[Depends(auth.require_admin)])

LOW_STOCK_THRESHOLD = 10


@router.get("/products", response_model=list[schemas.ProductRead])
def list_all_products(db: Session = Depends(get_db)):
    # Unlike the public GET /api/products, this includes inactive/hidden
    # products so the admin can find and re-enable them.
    products = db.scalars(select(models.Product).order_by(models.Product.name)).all()
    return [_to_read(p) for p in products]


@router.get("/workshops", response_model=list[schemas.WorkshopRead])
def list_all_workshops(db: Session = Depends(get_db)):
    # Unlike the public GET /api/workshops, this includes inactive tiers so
    # the admin can find and re-enable them.
    workshops = db.scalars(
        select(models.Workshop).order_by(models.Workshop.sort_order, models.Workshop.name)
    ).all()
    return [_workshop_to_read(w) for w in workshops]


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


@router.post("/change-password", status_code=204)
def change_password(
    payload: schemas.ChangePasswordPayload,
    db: Session = Depends(get_db),
    admin: models.User = Depends(auth.require_admin),
):
    if not auth.verify_password(payload.current_password, admin.password_hash):
        raise HTTPException(status_code=401, detail="Current password is incorrect")
    admin.password_hash = auth.hash_password(payload.new_password)
    db.commit()


@router.get("/stats", response_model=schemas.AdminStats)
def stats(db: Session = Depends(get_db)):
    total_orders = db.scalar(select(func.count(models.Order.id))) or 0
    new_orders = (
        db.scalar(select(func.count(models.Order.id)).where(models.Order.fulfillment_status == "new"))
        or 0
    )
    total_products = db.scalar(select(func.count(models.Product.id))) or 0
    unread_messages = (
        db.scalar(
            select(func.count(models.ContactMessage.id)).where(models.ContactMessage.is_read.is_(False))
        )
        or 0
    )
    subscribers = db.scalar(select(func.count(models.NewsletterSubscriber.id))) or 0
    customers = (
        db.scalar(select(func.count(models.User.id)).where(models.User.role == "customer")) or 0
    )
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
        unread_messages=unread_messages,
        subscribers=subscribers,
        customers=customers,
    )


# ---------------------------------------------------------------------------
# Stock
# ---------------------------------------------------------------------------


@router.patch("/products/{product_id}/stock", response_model=schemas.ProductRead)
def update_stock(product_id: str, payload: schemas.StockUpdate, db: Session = Depends(get_db)):
    product = db.get(models.Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    product.stock_quantity = payload.stock_quantity
    db.commit()
    db.refresh(product)
    return _to_read(product)


# ---------------------------------------------------------------------------
# Inbox: contact messages and subscription requests
# ---------------------------------------------------------------------------


@router.get("/messages", response_model=list[schemas.MessageRead])
def list_messages(db: Session = Depends(get_db)):
    return db.scalars(
        select(models.ContactMessage).order_by(models.ContactMessage.created_at.desc())
    ).all()


@router.patch("/messages/{message_id}", response_model=schemas.MessageRead)
def update_message(message_id: int, payload: schemas.MessageUpdate, db: Session = Depends(get_db)):
    message = db.get(models.ContactMessage, message_id)
    if not message:
        raise HTTPException(status_code=404, detail="Message not found")
    message.is_read = payload.is_read
    db.commit()
    db.refresh(message)
    return message


@router.delete("/messages/{message_id}", status_code=204)
def delete_message(message_id: int, db: Session = Depends(get_db)):
    message = db.get(models.ContactMessage, message_id)
    if not message:
        raise HTTPException(status_code=404, detail="Message not found")
    db.delete(message)
    db.commit()


# ---------------------------------------------------------------------------
# Newsletter subscribers
# ---------------------------------------------------------------------------


@router.get("/subscribers", response_model=list[schemas.NewsletterRead])
def list_subscribers(db: Session = Depends(get_db)):
    return db.scalars(
        select(models.NewsletterSubscriber).order_by(models.NewsletterSubscriber.created_at.desc())
    ).all()


@router.delete("/subscribers/{subscriber_id}", status_code=204)
def delete_subscriber(subscriber_id: int, db: Session = Depends(get_db)):
    subscriber = db.get(models.NewsletterSubscriber, subscriber_id)
    if not subscriber:
        raise HTTPException(status_code=404, detail="Subscriber not found")
    db.delete(subscriber)
    db.commit()


# ---------------------------------------------------------------------------
# Customers
# ---------------------------------------------------------------------------


@router.get("/customers", response_model=list[schemas.CustomerRead])
def list_customers(db: Session = Depends(get_db)):
    users = db.scalars(
        select(models.User).where(models.User.role == "customer").order_by(models.User.created_at.desc())
    ).all()
    totals = {
        user_id: (count, spent or 0.0)
        for user_id, count, spent in db.execute(
            select(models.Order.user_id, func.count(models.Order.id), func.sum(models.Order.total))
            .where(models.Order.user_id.is_not(None), models.Order.fulfillment_status != "cancelled")
            .group_by(models.Order.user_id)
        )
    }
    return [
        schemas.CustomerRead(
            id=u.id,
            name=u.name,
            email=u.email,
            created_at=u.created_at,
            order_count=totals.get(u.id, (0, 0.0))[0],
            total_spent=totals.get(u.id, (0, 0.0))[1],
        )
        for u in users
    ]
