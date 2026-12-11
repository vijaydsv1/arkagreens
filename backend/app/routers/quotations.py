from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import auth, models, schemas
from app.database import get_db

router = APIRouter(
    prefix="/api/admin/quotations", tags=["quotations"], dependencies=[Depends(auth.require_admin)]
)


def _totals(
    items: list[schemas.QuotationItemCreate], tax_rate: float, rounding_adjustment: float
) -> tuple[float, float, float]:
    subtotal = sum(item.unit_price * item.quantity for item in items)
    taxable_amount = sum(item.unit_price * item.quantity for item in items if item.taxable)
    tax_amount = taxable_amount * tax_rate / 100
    return subtotal, tax_amount, subtotal + tax_amount + rounding_adjustment


@router.get("", response_model=list[schemas.QuotationRead])
def list_quotations(db: Session = Depends(get_db)):
    quotations = db.scalars(
        select(models.Quotation).order_by(models.Quotation.created_at.desc())
    ).all()
    return quotations


@router.post("", response_model=schemas.QuotationRead, status_code=201)
def create_quotation(payload: schemas.QuotationCreate, db: Session = Depends(get_db)):
    subtotal, tax_amount, total = _totals(payload.items, payload.tax_rate, payload.rounding_adjustment)

    quotation = models.Quotation(
        customer_name=payload.customer_name,
        company_name=payload.company_name,
        phone=payload.phone,
        email=payload.email,
        address=payload.address,
        customer_gstin=payload.customer_gstin,
        activity_name=payload.activity_name,
        activity_participants=payload.activity_participants,
        activity_date=payload.activity_date,
        activity_timing=payload.activity_timing,
        valid_until=payload.valid_until,
        tax_rate=payload.tax_rate,
        rounding_adjustment=payload.rounding_adjustment,
        notes=payload.notes,
        terms=payload.terms,
        inclusions_title=payload.inclusions_title,
        inclusions=payload.inclusions,
        prepared_by=payload.prepared_by,
        prepared_by_title=payload.prepared_by_title,
        subtotal=subtotal,
        tax_amount=tax_amount,
        total=total,
        items=[
            models.QuotationItem(
                name=item.name,
                description=item.description,
                unit=item.unit,
                unit_price=item.unit_price,
                quantity=item.quantity,
                taxable=item.taxable,
            )
            for item in payload.items
        ],
    )
    db.add(quotation)
    db.commit()
    db.refresh(quotation)
    return quotation


@router.put("/{quotation_id}", response_model=schemas.QuotationRead)
def update_quotation(
    quotation_id: int, payload: schemas.QuotationUpdate, db: Session = Depends(get_db)
):
    quotation = db.get(models.Quotation, quotation_id)
    if not quotation:
        raise HTTPException(status_code=404, detail="Quotation not found")

    updates = payload.model_dump(exclude_unset=True)
    new_items = updates.pop("items", None)
    for field, value in updates.items():
        setattr(quotation, field, value)

    if new_items is not None:
        quotation.items = [
            models.QuotationItem(
                name=item["name"],
                description=item.get("description", ""),
                unit=item["unit"],
                unit_price=item["unit_price"],
                quantity=item["quantity"],
                taxable=item.get("taxable", True),
            )
            for item in new_items
        ]

    # Recompute totals whenever items, tax rate, or the rounding adjustment changed.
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
            for i in quotation.items
        ]
        subtotal, tax_amount, total = _totals(
            items_for_totals, quotation.tax_rate, quotation.rounding_adjustment
        )
        quotation.subtotal = subtotal
        quotation.tax_amount = tax_amount
        quotation.total = total

    db.commit()
    db.refresh(quotation)
    return quotation


@router.delete("/{quotation_id}", status_code=204)
def delete_quotation(quotation_id: int, db: Session = Depends(get_db)):
    quotation = db.get(models.Quotation, quotation_id)
    if not quotation:
        raise HTTPException(status_code=404, detail="Quotation not found")
    db.delete(quotation)
    db.commit()
