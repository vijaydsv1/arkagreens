import hashlib
import hmac
import json
import os

import razorpay
from fastapi import APIRouter, Depends, HTTPException, Request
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


def _mark_paid(order: models.Order, razorpay_payment_id: str, db: Session) -> None:
    """Flip an order to paid and send the notification email, exactly once.

    Called from both the client-driven /verify flow and the /webhook
    reconciliation path -- idempotent so it's safe if both fire for the
    same order.
    """
    if order.payment_status == "paid":
        return

    order.payment_status = "paid"
    order.razorpay_payment_id = razorpay_payment_id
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

    _mark_paid(order, payload.razorpay_payment_id, db)

    return schemas.PaymentVerifyResponse(db_order_id=order.id, payment_status=order.payment_status)


@router.post("/webhook", include_in_schema=False)
async def razorpay_webhook(request: Request, db: Session = Depends(get_db)):
    """Server-to-server reconciliation for payments the browser never
    reports back (tab closed, network drop, etc. before the client-side
    `handler` callback fires). Configure this URL in the Razorpay Dashboard
    -> Webhooks, subscribed to `payment.captured` and `payment.failed`.
    """
    webhook_secret = os.getenv("RAZORPAY_WEBHOOK_SECRET", "").strip()
    if not webhook_secret:
        raise HTTPException(status_code=503, detail="Webhook not configured")

    body = await request.body()
    signature = request.headers.get("X-Razorpay-Signature", "")
    expected = hmac.new(webhook_secret.encode("utf-8"), body, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, signature):
        raise HTTPException(status_code=400, detail="Invalid webhook signature")

    event = json.loads(body)
    event_type = event.get("event")
    payment_entity = event.get("payload", {}).get("payment", {}).get("entity", {})
    razorpay_order_id = payment_entity.get("order_id")
    razorpay_payment_id = payment_entity.get("id")

    if not razorpay_order_id:
        return {"status": "ignored"}

    order = db.scalar(
        select(models.Order).where(models.Order.razorpay_order_id == razorpay_order_id)
    )
    if not order:
        return {"status": "ignored"}

    if event_type == "payment.captured":
        _mark_paid(order, razorpay_payment_id, db)
    elif event_type == "payment.failed" and order.payment_status == "pending":
        order.payment_status = "failed"
        db.commit()

    return {"status": "ok"}
