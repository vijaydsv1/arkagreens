import os
import uuid

from fastapi import APIRouter, Depends, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app import auth, models, schemas
from app.database import get_db

router = APIRouter(prefix="/api/admin/business-profile", tags=["business"])

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "uploads", "signature")
ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_IMAGE_BYTES = 2 * 1024 * 1024


def _get_or_create(db: Session) -> models.BusinessProfile:
    profile = db.get(models.BusinessProfile, 1)
    if not profile:
        profile = models.BusinessProfile(id=1)
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


@router.get("", response_model=schemas.BusinessProfileRead, dependencies=[Depends(auth.require_admin)])
def get_business_profile(db: Session = Depends(get_db)):
    return _get_or_create(db)


@router.put("", response_model=schemas.BusinessProfileRead, dependencies=[Depends(auth.require_admin)])
def update_business_profile(payload: schemas.BusinessProfileUpdate, db: Session = Depends(get_db)):
    profile = _get_or_create(db)
    for field, value in payload.model_dump().items():
        setattr(profile, field, value)
    db.commit()
    db.refresh(profile)
    return profile


@router.post(
    "/signature", response_model=schemas.BusinessProfileRead, dependencies=[Depends(auth.require_admin)]
)
async def upload_signature(file: UploadFile, db: Session = Depends(get_db)):
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=400, detail="Only JPEG, PNG, or WebP images are allowed.")

    contents = await file.read()
    if len(contents) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=400, detail="Image must be 2MB or smaller.")

    os.makedirs(UPLOAD_DIR, exist_ok=True)
    extension = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}[file.content_type]
    filename = f"signature-{uuid.uuid4().hex[:8]}{extension}"
    with open(os.path.join(UPLOAD_DIR, filename), "wb") as f:
        f.write(contents)

    profile = _get_or_create(db)
    profile.signature_url = f"/uploads/signature/{filename}"
    db.commit()
    db.refresh(profile)
    return profile


@router.delete(
    "/signature", response_model=schemas.BusinessProfileRead, dependencies=[Depends(auth.require_admin)]
)
def remove_signature(db: Session = Depends(get_db)):
    """Revert to the bundled default signature (frontend-side fallback) by
    clearing the uploaded one."""
    profile = _get_or_create(db)
    profile.signature_url = None
    db.commit()
    db.refresh(profile)
    return profile
