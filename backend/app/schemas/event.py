from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP

from pydantic import BaseModel, ConfigDict, Field, StrictInt, field_validator


def _clean_non_empty(value: str, field_name: str, max_length: int) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValueError(f"{field_name} must not be blank.")
    if len(cleaned) > max_length:
        raise ValueError(f"{field_name} must be {max_length} characters or fewer.")
    return cleaned


class EventCreate(BaseModel):
    event_code: str
    name: str
    venue: str
    category: str
    date_time: datetime
    ticket_price: Decimal = Field(ge=0)
    seats_available: StrictInt = Field(ge=0)

    @field_validator("event_code")
    @classmethod
    def validate_event_code(cls, value: str) -> str:
        return _clean_non_empty(value, "event_code", 50)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        return _clean_non_empty(value, "name", 200)

    @field_validator("venue")
    @classmethod
    def validate_venue(cls, value: str) -> str:
        return _clean_non_empty(value, "venue", 200)

    @field_validator("category")
    @classmethod
    def validate_category(cls, value: str) -> str:
        return _clean_non_empty(value, "category", 30).lower()

    @field_validator("date_time")
    @classmethod
    def normalize_date_time(cls, value: datetime) -> datetime:
        if value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value.astimezone(timezone.utc)

    @field_validator("ticket_price")
    @classmethod
    def validate_ticket_price(cls, value: Decimal) -> Decimal:
        if value < 0:
            raise ValueError("ticket_price must be non-negative.")
        return value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


class EventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event_code: str
    name: str
    venue: str
    category: str
    date_time: datetime
    ticket_price: Decimal
    seats_available: int
    created_at: datetime
    updated_at: datetime
