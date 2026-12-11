from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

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


def list_user_bookings(db: Session, user_id: int) -> list[Booking]:
    """Return all bookings for a user ordered by booked_at descending."""
    stmt = (
        select(Booking)
        .options(joinedload(Booking.event))
        .where(Booking.user_id == user_id)
        .order_by(Booking.booked_at.desc(), Booking.id.desc())
    )
    return list(db.execute(stmt).scalars().all())


def cancel_booking(db: Session, *, user_id: int, booking_id: int) -> Booking:
    """Atomically cancel an upcoming confirmed booking owned by the user."""
    booking = db.execute(
        select(Booking).where(Booking.id == booking_id).with_for_update()
    ).scalar_one_or_none()
    if booking is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Booking with id {booking_id} not found.",
        )

    if booking.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not allowed to cancel another user's booking.",
        )

    if booking.status == "cancelled":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This booking has already been cancelled.",
        )

    event = db.execute(
        select(Event).where(Event.id == booking.event_id).with_for_update()
    ).scalar_one()
    event_dt = (
        event.date_time
        if event.date_time.tzinfo is not None
        else event.date_time.replace(tzinfo=timezone.utc)
    )
    if event_dt <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Bookings for past or started events cannot be cancelled.",
        )

    booking.status = "cancelled"
    event.seats_available += booking.tickets
    db.commit()
    db.refresh(booking)
    return booking


def list_all_bookings(
    db: Session,
    *,
    event_id: int | None = None,
    booking_status: str | None = None,
) -> list[Booking]:
    """Return all bookings across users for admin overview, with optional filters."""
    stmt = select(Booking).options(
        joinedload(Booking.user),
        joinedload(Booking.event),
    )
    if event_id is not None:
        stmt = stmt.where(Booking.event_id == event_id)
    if booking_status is not None:
        stmt = stmt.where(Booking.status == booking_status)

    stmt = stmt.order_by(Booking.booked_at.desc(), Booking.id.desc())
    return list(db.execute(stmt).scalars().all())
