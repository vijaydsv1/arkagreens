import os
import uuid

from fastapi import APIRouter, Depends, HTTPException, UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import auth, models
from app.database import get_db

router = APIRouter(tags=["site"])

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "uploads", "site")
ALLOWED_IMAGE_TYPES = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}
MAX_IMAGE_BYTES = 8 * 1024 * 1024

# Slots the admin can fill. Anything else is rejected, so the public site only
# ever reads keys it knows how to place.
SLOTS: dict[str, str] = {
    "hero-1": "Homepage hero: photo 1",
    "hero-2": "Homepage hero: photo 2",
    "hero-3": "Homepage hero: photo 3",
    "category-microgreens": "Category card: Microgreens",
    "category-sprouts": "Category card: Sprouts",
    "category-flowers": "Category card: Edible Flowers",
    "about-microgreens": "\"What are microgreens\" section photo",
    "why-us": "\"Why Arka Greens\" section photo",
}


@router.get("/api/site-images")
def public_site_images(db: Session = Depends(get_db)) -> dict[str, str]:
    return {row.key: row.url for row in db.scalars(select(models.SiteImage))}


@router.get("/api/admin/site-slots", dependencies=[Depends(auth.require_admin)])
def list_slots(db: Session = Depends(get_db)):
    current = {row.key: row.url for row in db.scalars(select(models.SiteImage))}
    return [{"key": k, "label": label, "url": current.get(k)} for k, label in SLOTS.items()]


@router.post("/api/admin/site-images/{key}", dependencies=[Depends(auth.require_admin)])
async def upload_site_image(key: str, file: UploadFile, db: Session = Depends(get_db)):
    if key not in SLOTS:
        raise HTTPException(status_code=404, detail="Unknown photo slot")
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=400, detail="Only JPEG, PNG, or WebP images are allowed.")
    contents = await file.read()
    if len(contents) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=400, detail="Image must be 8MB or smaller.")

    os.makedirs(UPLOAD_DIR, exist_ok=True)
    filename = f"{key}-{uuid.uuid4().hex[:8]}{ALLOWED_IMAGE_TYPES[file.content_type]}"
    with open(os.path.join(UPLOAD_DIR, filename), "wb") as f:
        f.write(contents)

    row = db.get(models.SiteImage, key)
    url = f"/uploads/site/{filename}"
    if row:
        row.url = url
    else:
        db.add(models.SiteImage(key=key, url=url))
    db.commit()
    return {"key": key, "url": url}


@router.delete("/api/admin/site-images/{key}", status_code=204, dependencies=[Depends(auth.require_admin)])
def reset_site_image(key: str, db: Session = Depends(get_db)):
    row = db.get(models.SiteImage, key)
    if row:
        db.delete(row)
        db.commit()
