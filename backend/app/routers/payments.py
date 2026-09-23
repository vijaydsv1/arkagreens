import os

import razorpay
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import auth, models, schemas
from app.database import get_db
from app.email import send_notification

router = APIRouter(prefix="/api/payments", tags=["payments"])


def _razorpay_client() -> razorpay.Client:
    key_id = os.getenv("RAZORPAY_KEY_ID")
    key_secret = os.getenv("RAZORPAY_KEY_SECRET")
    if not key_id or not key_secret:
        raise HTTPException(
            status_code=503,
            detail=(
                "Online payment isn't configured yet. Please submit your order as "
                "an inquiry instead, or contact us directly."
            ),
        )
    return razorpay.Client(auth=(key_id, key_secret))


@router.post("/create-order", response_model=schemas.PaymentOrderResponse, status_code=201)
def create_payment_order(
    payload: schemas.PaymentOrderCreate,
    db: Session = Depends(get_db),
    current_user: models.User | None = Depends(auth.get_optional_user),
):
    client = _razorpay_client()

    total = sum(item.unit_price * item.quantity for item in payload.items)
    amount_paise = round(total * 100)

    order = models.Order(
        user_id=current_user.id if current_user else None,
        customer_name=payload.customer_name,
        phone=payload.phone,
        email=payload.email,
        address=payload.address,
        notes=payload.notes,
        total=total,
        payment_method="razorpay",
        payment_status="pending",
        items=[
            models.OrderItem(
                name=item.name,
                unit=item.unit,
                unit_price=item.unit_price,
                quantity=item.quantity,
            )
            for item in payload.items
        ],
    )
    db.add(order)
    db.commit()
    db.refresh(order)

    try:
        rp_order = client.order.create(
            {
                "amount": amount_paise,
                "currency": "INR",
                "receipt": f"order_{order.id}",
                "notes": {"db_order_id": str(order.id)},
            }
        )
    except Exception as exc:
        order.payment_status = "failed"
        db.commit()
        raise HTTPException(status_code=502, detail="Could not start payment. Please try again.") from exc

    order.razorpay_order_id = rp_order["id"]
    db.commit()

    return schemas.PaymentOrderResponse(
        db_order_id=order.id,
        razorpay_order_id=rp_order["id"],
        amount=amount_paise,
        currency="INR",
        key_id=os.environ["RAZORPAY_KEY_ID"],
    )


@router.post("/verify", response_model=schemas.PaymentVerifyResponse)
def verify_payment(payload: schemas.PaymentVerify, db: Session = Depends(get_db)):
    order = db.scalar(
        select(models.Order).where(models.Order.razorpay_order_id == payload.razorpay_order_id)
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    client = _razorpay_client()

    try:
        client.utility.verify_payment_signature(
            {
                "razorpay_order_id": payload.razorpay_order_id,
                "razorpay_payment_id": payload.razorpay_payment_id,
                "razorpay_signature": payload.razorpay_signature,
            }
        )
    except razorpay.errors.SignatureVerificationError:
        order.payment_status = "failed"
        db.commit()
        raise HTTPException(status_code=400, detail="Payment verification failed")

    order.payment_status = "paid"
    order.razorpay_payment_id = payload.razorpay_payment_id
    db.commit()

    lines = "\n".join(
        f"  - {item.quantity} x {item.name} ({item.unit}) @ Rs.{item.unit_price:.2f}"
        for item in order.items
    )
    send_notification(
        subject=f"Payment received from {order.customer_name} (Rs.{order.total:.2f})",
        body=(
            f"Customer: {order.customer_name}\n"
            f"Phone: {order.phone}\n"
            f"Email: {order.email}\n"
            f"Address: {order.address}\n"
            f"Notes: {order.notes or '(none)'}\n\n"
            f"Items:\n{lines}\n\n"
            f"Total: Rs.{order.total:.2f}\n\n"
            f"Razorpay payment ID: {order.razorpay_payment_id}\n"
            "Payment has been verified and collected."
        ),
    )

    return schemas.PaymentVerifyResponse(db_order_id=order.id, payment_status=order.payment_status)
