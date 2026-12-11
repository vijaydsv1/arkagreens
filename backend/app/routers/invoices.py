from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import auth, models, schemas
from app.database import get_db
from app.routers.quotations import _totals

router = APIRouter(
    prefix="/api/admin/invoices", tags=["invoices"], dependencies=[Depends(auth.require_admin)]
)

IST = timezone(timedelta(hours=5, minutes=30))


def _next_number(db: Session) -> str:
    """AG/INV/<financial year>/<4-digit sequence>, e.g. AG/INV/2026-27/0001.
    The Indian financial year runs April to March."""
    now = datetime.now(IST)
    start = now.year if now.month >= 4 else now.year - 1
    prefix = f"AG/INV/{start}-{(start + 1) % 100:02d}/"
    existing = db.scalars(
        select(models.Invoice.invoice_number).where(models.Invoice.invoice_number.like(f"{prefix}%"))
    ).all()
    highest = 0
    for number in existing:
        try:
            highest = max(highest, int(number.rsplit("/", 1)[1]))
        except (IndexError, ValueError):
            continue
    return f"{prefix}{highest + 1:04d}"


def _settle(invoice: models.Invoice, explicit_status: str | None) -> None:
    """Keep status and amount_paid consistent with each other."""
    total = invoice.total
    if invoice.status == "cancelled":
        return
    if explicit_status == "paid":
        invoice.amount_paid = total
    if invoice.amount_paid > total:
        invoice.amount_paid = total
    if total > 0 and invoice.amount_paid >= total:
        invoice.status = "paid"
    elif invoice.amount_paid > 0:
        invoice.status = "partially_paid"
    elif invoice.status in ("paid", "partially_paid"):
        invoice.status = "sent"


def _items(payload_items) -> list[models.InvoiceItem]:
    return [
        models.InvoiceItem(
            name=i.name,
            description=i.description,
            unit=i.unit,
            unit_price=i.unit_price,
            quantity=i.quantity,
            taxable=i.taxable,
        )
        for i in payload_items
    ]


@router.get("", response_model=list[schemas.InvoiceRead])
def list_invoices(db: Session = Depends(get_db)):
    return db.scalars(select(models.Invoice).order_by(models.Invoice.created_at.desc())).all()


@router.post("", response_model=schemas.InvoiceRead, status_code=201)
def create_invoice(payload: schemas.InvoiceCreate, db: Session = Depends(get_db)):
    subtotal, tax_amount, total = _totals(payload.items, payload.tax_rate, payload.rounding_adjustment)
    data = payload.model_dump(exclude={"items", "invoice_date"})
    invoice = models.Invoice(
        **data,
        invoice_number=_next_number(db),
        invoice_date=payload.invoice_date or datetime.now(timezone.utc),
        subtotal=subtotal,
        tax_amount=tax_amount,
        total=total,
        items=_items(payload.items),
    )
    _settle(invoice, payload.status)
    db.add(invoice)
    db.commit()
    db.refresh(invoice)
    return invoice


@router.post("/from-quotation/{quotation_id}", response_model=schemas.InvoiceRead, status_code=201)
def invoice_from_quotation(quotation_id: int, db: Session = Depends(get_db)):
    quotation = db.get(models.Quotation, quotation_id)
    if not quotation:
        raise HTTPException(status_code=404, detail="Quotation not found")
    existing = db.scalar(select(models.Invoice).where(models.Invoice.quotation_id == quotation_id))
    if existing:
        raise HTTPException(
            status_code=409, detail=f"An invoice already exists for this quotation ({existing.invoice_number})"
        )

    now = datetime.now(timezone.utc)
    invoice = models.Invoice(
        invoice_number=_next_number(db),
        category="workshop" if quotation.activity_name else "other",
        customer_name=quotation.customer_name,
        company_name=quotation.company_name,
        phone=quotation.phone,
        email=quotation.email,
        address=quotation.address,
        customer_gstin=quotation.customer_gstin,
        activity_name=quotation.activity_name,
        activity_participants=quotation.activity_participants,
        activity_date=quotation.activity_date,
        activity_timing=quotation.activity_timing,
        invoice_date=now,
        due_date=now + timedelta(days=7),
        tax_rate=quotation.tax_rate,
        rounding_adjustment=quotation.rounding_adjustment,
        notes=quotation.notes,
        terms=quotation.terms,
        inclusions_title=quotation.inclusions_title,
        inclusions=quotation.inclusions,
        prepared_by=quotation.prepared_by,
        prepared_by_title=quotation.prepared_by_title,
        status="draft",
        quotation_id=quotation.id,
        subtotal=quotation.subtotal,
        tax_amount=quotation.tax_amount,
        total=quotation.total,
        items=[
            models.InvoiceItem(
                name=i.name,
                description=i.description,
                unit=i.unit,
                unit_price=i.unit_price,
                quantity=i.quantity,
                taxable=i.taxable,
            )
            for i in quotation.items
        ],
    )
    if quotation.status in ("draft", "sent"):
        quotation.status = "accepted"
    db.add(invoice)
    db.commit()
    db.refresh(invoice)
    return invoice


@router.put("/{invoice_id}", response_model=schemas.InvoiceRead)
def update_invoice(invoice_id: int, payload: schemas.InvoiceUpdate, db: Session = Depends(get_db)):
    invoice = db.get(models.Invoice, invoice_id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")

    updates = payload.model_dump(exclude_unset=True)
    new_items = updates.pop("items", None)
    explicit_status = updates.get("status")
    for field, value in updates.items():
        if field in ("invoice_date", "due_date") and value is None:
            continue
        setattr(invoice, field, value)

    if new_items is not None:
        invoice.items = _items(payload.items or [])

    if new_items is not None or "tax_rate" in updates or "rounding_adjustment" in updates:
        items_for_totals = payload.items if new_items is not None else [
            schemas.QuotationItemCreate(
                name=i.name,
                description=i.description,
                unit=i.unit,
                unit_price=i.unit_price,
                quantity=i.quantity,
                taxable=i.taxable,
            )
            for i in invoice.items
        ]
        invoice.subtotal, invoice.tax_amount, invoice.total = _totals(
            items_for_totals, invoice.tax_rate, invoice.rounding_adjustment
        )

    _settle(invoice, explicit_status)
    db.commit()
    db.refresh(invoice)
    return invoice


@router.delete("/{invoice_id}", status_code=204)
def delete_invoice(invoice_id: int, db: Session = Depends(get_db)):
    invoice = db.get(models.Invoice, invoice_id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    if invoice.status not in ("draft", "cancelled"):
        raise HTTPException(
            status_code=409,
            detail="Only draft or cancelled invoices can be deleted. Cancel the invoice instead.",
        )
    db.delete(invoice)
    db.commit()
