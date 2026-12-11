from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.booking import (
    BookingCreate,
    BookingResponse,
    BookingWithEventResponse,
)
from app.services import booking_service

router = APIRouter(prefix="/api", tags=["bookings"])


@router.post(
    "/events/{event_id}/book",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED,
)
def book_event_tickets(
    event_id: int,
    payload: BookingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BookingResponse:
    return booking_service.book_tickets(
        db,
        user_id=current_user.id,
        event_id=event_id,
        tickets=payload.tickets,
    )


@router.get(
    "/bookings/me",
    response_model=list[BookingWithEventResponse],
    status_code=status.HTTP_200_OK,
)
def get_my_bookings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[BookingWithEventResponse]:
    return booking_service.list_user_bookings(db, current_user.id)


@router.delete(
    "/bookings/{booking_id}",
    response_model=BookingResponse,
    status_code=status.HTTP_200_OK,
)
def cancel_my_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BookingResponse:
    return booking_service.cancel_booking(
        db,
        user_id=current_user.id,
        booking_id=booking_id,
    )
