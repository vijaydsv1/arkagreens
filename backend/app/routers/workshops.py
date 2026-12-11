import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import auth, models, schemas
from app.database import get_db

router = APIRouter(prefix="/api/workshops", tags=["workshops"])


def _to_read(workshop: models.Workshop) -> schemas.WorkshopRead:
    return schemas.WorkshopRead(
        id=workshop.id,
        level=workshop.level,
        name=workshop.name,
        duration=workshop.duration,
        schedule=workshop.schedule,
        tagline=workshop.tagline,
        price=workshop.price,
        is_featured=workshop.is_featured,
        is_active=workshop.is_active,
        sort_order=workshop.sort_order,
        topics=json.loads(workshop.topics) if workshop.topics else [],
        created_at=workshop.created_at,
        updated_at=workshop.updated_at,
    )


@router.get("", response_model=list[schemas.WorkshopRead])
def list_workshops(db: Session = Depends(get_db)):
    workshops = db.scalars(
        select(models.Workshop)
        .where(models.Workshop.is_active.is_(True))
        .order_by(models.Workshop.sort_order, models.Workshop.name)
    ).all()
    return [_to_read(w) for w in workshops]


@router.post("", response_model=schemas.WorkshopRead, status_code=201)
def create_workshop(
    payload: schemas.WorkshopCreate,
    db: Session = Depends(get_db),
    _admin: models.User = Depends(auth.require_admin),
):
    if db.get(models.Workshop, payload.id):
        raise HTTPException(status_code=409, detail="A workshop with this id already exists.")

    workshop = models.Workshop(
        id=payload.id,
        level=payload.level,
        name=payload.name,
        duration=payload.duration,
        schedule=payload.schedule,
        tagline=payload.tagline,
        price=payload.price,
        is_featured=payload.is_featured,
        is_active=payload.is_active,
        sort_order=payload.sort_order,
        topics=json.dumps(payload.topics),
    )
    db.add(workshop)
    db.commit()
    db.refresh(workshop)
    return _to_read(workshop)


@router.put("/{workshop_id}", response_model=schemas.WorkshopRead)
def update_workshop(
    workshop_id: str,
    payload: schemas.WorkshopUpdate,
    db: Session = Depends(get_db),
    _admin: models.User = Depends(auth.require_admin),
):
    workshop = db.get(models.Workshop, workshop_id)
    if not workshop:
        raise HTTPException(status_code=404, detail="Workshop not found")

    updates = payload.model_dump(exclude_unset=True)
    if "topics" in updates:
        topics = updates.pop("topics")
        workshop.topics = json.dumps(topics if topics is not None else [])
    for field, value in updates.items():
        setattr(workshop, field, value)

    db.commit()
    db.refresh(workshop)
    return _to_read(workshop)


@router.delete("/{workshop_id}", status_code=204)
def delete_workshop(
    workshop_id: str,
    db: Session = Depends(get_db),
    _admin: models.User = Depends(auth.require_admin),
):
    workshop = db.get(models.Workshop, workshop_id)
    if not workshop:
        raise HTTPException(status_code=404, detail="Workshop not found")
    db.delete(workshop)
    db.commit()
