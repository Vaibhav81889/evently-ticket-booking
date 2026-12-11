from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.booking import Booking
from app.models.event import Event


def book_tickets(
    db: Session, *, user_id: int, event_id: int, tickets: int
) -> Booking:
    """Atomically book tickets for an upcoming event with a row lock."""
    event = db.execute(
        select(Event).where(Event.id == event_id).with_for_update()
    ).scalar_one_or_none()
    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event with id {event_id} not found.",
        )

    event_dt = (
        event.date_time
        if event.date_time.tzinfo is not None
        else event.date_time.replace(tzinfo=timezone.utc)
    )
    if event_dt <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Past events cannot be booked.",
        )

    if event.seats_available < tickets:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Not enough seats available for this event.",
        )

    event.seats_available -= tickets
    total_price = (event.ticket_price * tickets).quantize(
        Decimal("0.01"), rounding=ROUND_HALF_UP
    )
    booking = Booking(
        user_id=user_id,
        event_id=event_id,
        tickets=tickets,
        total_price=total_price,
        status="confirmed",
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return booking
