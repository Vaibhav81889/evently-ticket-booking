from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.event import Event
from app.schemas.event import EventCreate, EventSearchParams, EventUpdate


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


def list_upcoming_events(db: Session) -> list[Event]:
    """Return all upcoming events ordered chronologically."""
    now = datetime.now(timezone.utc)
    stmt = (
        select(Event)
        .where(Event.date_time > now)
        .order_by(Event.date_time.asc())
    )
    return list(db.execute(stmt).scalars().all())


def search_events(db: Session, params: EventSearchParams) -> list[Event]:
    """Search upcoming events with optional text, category, date, and price filters."""
    now = datetime.now(timezone.utc)
    stmt = select(Event).where(Event.date_time > now)

    if params.name:
        stmt = stmt.where(Event.name.ilike(f"%{params.name}%"))
    if params.venue:
        stmt = stmt.where(Event.venue.ilike(f"%{params.venue}%"))
    if params.category:
        stmt = stmt.where(func.lower(Event.category) == params.category)
    if params.date_from is not None:
        stmt = stmt.where(Event.date_time >= params.date_from)
    if params.date_to is not None:
        stmt = stmt.where(Event.date_time <= params.date_to)
    if params.min_price is not None:
        stmt = stmt.where(Event.ticket_price >= params.min_price)
    if params.max_price is not None:
        stmt = stmt.where(Event.ticket_price <= params.max_price)

    stmt = stmt.order_by(Event.date_time.asc())
    return list(db.execute(stmt).scalars().all())


def _get_event_or_404(db: Session, event_id: int) -> Event:
    event = db.get(Event, event_id)
    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event with id {event_id} not found.",
        )
    return event


def update_event(db: Session, event_id: int, payload: EventUpdate) -> Event:
    """Update an existing event, enforcing unique event_code across other events."""
    event = _get_event_or_404(db, event_id)

    collision = db.execute(
        select(Event).where(
            Event.event_code == payload.event_code,
            Event.id != event_id,
        )
    ).scalar_one_or_none()
    if collision is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"An event with event_code '{payload.event_code}' already exists.",
        )

    for field, value in payload.model_dump().items():
        setattr(event, field, value)
    event.updated_at = datetime.now(timezone.utc)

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


def delete_event(db: Session, event_id: int) -> None:
    """Delete an existing event by ID."""
    event = _get_event_or_404(db, event_id)
    db.delete(event)
    db.commit()


def add_event_seats(db: Session, event_id: int, additional_seats: int) -> Event:
    """Atomically increment seats_available for an event with a row lock."""
    event = db.execute(
        select(Event).where(Event.id == event_id).with_for_update()
    ).scalar_one_or_none()
    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event with id {event_id} not found.",
        )

    event.seats_available += additional_seats
    event.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(event)
    return event
