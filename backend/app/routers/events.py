from datetime import datetime
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_admin
from app.models.user import User
from app.schemas.event import (
    AddSeatsRequest,
    EventCreate,
    EventResponse,
    EventSearchParams,
    EventUpdate,
)
from app.services import event_service

router = APIRouter(prefix="/api/events", tags=["events"])


def get_event_search_params(
    name: str | None = Query(default=None),
    venue: str | None = Query(default=None),
    category: str | None = Query(default=None),
    date_from: datetime | None = Query(default=None),
    date_to: datetime | None = Query(default=None),
    min_price: Decimal | None = Query(default=None, ge=0),
    max_price: Decimal | None = Query(default=None, ge=0),
) -> EventSearchParams:
    try:
        return EventSearchParams(
            name=name,
            venue=venue,
            category=category,
            date_from=date_from,
            date_to=date_to,
            min_price=min_price,
            max_price=max_price,
        )
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=[{"loc": err["loc"], "msg": err["msg"]} for err in exc.errors()],
        ) from exc


@router.post("", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
def create_event(
    payload: EventCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> EventResponse:
    return event_service.create_event(db, payload)


@router.get("", response_model=list[EventResponse], status_code=status.HTTP_200_OK)
def list_events(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[EventResponse]:
    return event_service.list_upcoming_events(db)


@router.get("/search", response_model=list[EventResponse], status_code=status.HTTP_200_OK)
def search_events(
    params: EventSearchParams = Depends(get_event_search_params),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[EventResponse]:
    return event_service.search_events(db, params)


@router.put("/{event_id}", response_model=EventResponse, status_code=status.HTTP_200_OK)
def update_event(
    event_id: int,
    payload: EventUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> EventResponse:
    return event_service.update_event(db, event_id, payload)


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(
    event_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> None:
    event_service.delete_event(db, event_id)


@router.patch(
    "/{event_id}/seats", response_model=EventResponse, status_code=status.HTTP_200_OK
)
def add_event_seats(
    event_id: int,
    payload: AddSeatsRequest,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> EventResponse:
    return event_service.add_event_seats(db, event_id, payload.additional_seats)
