from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.event import Event
from app.schemas.event import EventCreate


def create_event(db: Session, payload: EventCreate) -> Event:
    """Create a new event, enforcing unique event_code."""
    existing = db.execute(
        select(Event).where(Event.event_code == payload.event_code)
    ).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"An event with event_code '{payload.event_code}' already exists.",
        )

    event = Event(**payload.model_dump())
    db.add(event)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"An event with event_code '{payload.event_code}' already exists.",
        ) from exc

    db.refresh(event)
    return event
