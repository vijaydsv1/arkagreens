import json
import os
import uuid

from fastapi import APIRouter, Depends, HTTPException, UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import auth, models, schemas
from app.database import get_db

router = APIRouter(prefix="/api/products", tags=["products"])

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "uploads", "products")
ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_IMAGE_BYTES = 5 * 1024 * 1024


def _to_read(product: models.Product) -> schemas.ProductRead:
    return schemas.ProductRead(
        id=product.id,
        name=product.name,
        category=product.category,
        benefits=product.benefits,
        price=product.price,
        unit=product.unit,
        stock_quantity=product.stock_quantity,
        is_active=product.is_active,
        is_featured=product.is_featured,
        image_url=product.image_url,
        details=json.loads(product.details) if product.details else None,
        guide_description=product.guide_description,
        guide_harvest_window=product.guide_harvest_window,
        guide_shelf_life=product.guide_shelf_life,
        guide_how_to_grow=json.loads(product.guide_how_to_grow) if product.guide_how_to_grow else None,
        guide_storage_seeds=product.guide_storage_seeds,
        guide_storage_harvested=product.guide_storage_harvested,
        guide_how_to_use=json.loads(product.guide_how_to_use) if product.guide_how_to_use else None,
        created_at=product.created_at,
        updated_at=product.updated_at,
    )


@router.get("", response_model=list[schemas.ProductRead])
def list_products(category: str | None = None, db: Session = Depends(get_db)):
    query = select(models.Product).where(models.Product.is_active.is_(True))
    if category:
        query = query.where(models.Product.category == category)
    products = db.scalars(query.order_by(models.Product.name)).all()
    return [_to_read(p) for p in products]


@router.get("/{product_id}", response_model=schemas.ProductRead)
def get_product(product_id: str, db: Session = Depends(get_db)):
    product = db.get(models.Product, product_id)
    if not product or not product.is_active:
        raise HTTPException(status_code=404, detail="Product not found")
    return _to_read(product)


@router.post("", response_model=schemas.ProductRead, status_code=201)
def create_product(
    payload: schemas.ProductCreate,
    db: Session = Depends(get_db),
    _admin: models.User = Depends(auth.require_admin),
):
    if db.get(models.Product, payload.id):
        raise HTTPException(status_code=409, detail="A product with this id already exists.")

    product = models.Product(
        id=payload.id,
        name=payload.name,
        category=payload.category,
        benefits=payload.benefits,
        price=payload.price,
        unit=payload.unit,
        stock_quantity=payload.stock_quantity,
        is_active=payload.is_active,
        is_featured=payload.is_featured,
        details=json.dumps(payload.details) if payload.details else None,
        guide_description=payload.guide_description,
        guide_harvest_window=payload.guide_harvest_window,
        guide_shelf_life=payload.guide_shelf_life,
        guide_how_to_grow=json.dumps([s.model_dump() for s in payload.guide_how_to_grow])
        if payload.guide_how_to_grow
        else None,
        guide_storage_seeds=payload.guide_storage_seeds,
        guide_storage_harvested=payload.guide_storage_harvested,
        guide_how_to_use=json.dumps(payload.guide_how_to_use) if payload.guide_how_to_use else None,
    )
    db.add(product)
    db.commit()
    db.refresh(product)
    return _to_read(product)


@router.put("/{product_id}", response_model=schemas.ProductRead)
def update_product(
    product_id: str,
    payload: schemas.ProductUpdate,
    db: Session = Depends(get_db),
    _admin: models.User = Depends(auth.require_admin),
):
    product = db.get(models.Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    updates = payload.model_dump(exclude_unset=True)
    if "details" in updates:
        details = updates.pop("details")
        product.details = json.dumps(details) if details else None
    if "guide_how_to_grow" in updates:
        steps = updates.pop("guide_how_to_grow")
        product.guide_how_to_grow = json.dumps(steps) if steps else None
    if "guide_how_to_use" in updates:
        bullets = updates.pop("guide_how_to_use")
        product.guide_how_to_use = json.dumps(bullets) if bullets else None
    for field, value in updates.items():
        setattr(product, field, value)

    db.commit()
    db.refresh(product)
    return _to_read(product)


@router.delete("/{product_id}", status_code=204)
def delete_product(
    product_id: str,
    db: Session = Depends(get_db),
    _admin: models.User = Depends(auth.require_admin),
):
    product = db.get(models.Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    db.delete(product)
    db.commit()


@router.post("/{product_id}/image", response_model=schemas.ProductRead)
async def upload_product_image(
    product_id: str,
    file: UploadFile,
    db: Session = Depends(get_db),
    _admin: models.User = Depends(auth.require_admin),
):
    product = db.get(models.Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=400, detail="Only JPEG, PNG, or WebP images are allowed.")

    contents = await file.read()
    if len(contents) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=400, detail="Image must be 5MB or smaller.")

    os.makedirs(UPLOAD_DIR, exist_ok=True)
    extension = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}[file.content_type]
    filename = f"{product_id}-{uuid.uuid4().hex[:8]}{extension}"
    with open(os.path.join(UPLOAD_DIR, filename), "wb") as f:
        f.write(contents)

    product.image_url = f"/uploads/products/{filename}"
    db.commit()
    db.refresh(product)
    return _to_read(product)
