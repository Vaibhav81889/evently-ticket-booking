from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest


def _event_payload(**overrides) -> dict:
    future_dt = (datetime.now(timezone.utc) + timedelta(days=10)).isoformat()
    base = {
        "event_code": "EVT-2026-001",
        "name": "Summer Jazz Night",
        "venue": "Blue Note Hall",
        "category": "  Concert ",
        "date_time": future_dt,
        "ticket_price": "79.50",
        "seats_available": 120,
    }
    base.update(overrides)
    return base


def test_admin_creates_event_returns_201(client, admin_headers):
    response = client.post("/api/events", json=_event_payload(), headers=admin_headers)

    assert response.status_code == 201
    data = response.json()
    assert isinstance(data["id"], int)
    assert data["event_code"] == "EVT-2026-001"
    assert data["name"] == "Summer Jazz Night"
    assert data["venue"] == "Blue Note Hall"
    assert data["category"] == "concert"
    parsed_dt = datetime.fromisoformat(data["date_time"].replace("Z", "+00:00"))
    assert parsed_dt.tzinfo is not None
    assert Decimal(str(data["ticket_price"])) == Decimal("79.50")
    assert data["seats_available"] == 120
    assert "created_at" in data
    assert "updated_at" in data


def test_admin_creates_event_with_custom_category(client, admin_headers):
    payload = _event_payload(event_code="EVT-WORKSHOP-1", category="  Workshop ")

    response = client.post("/api/events", json=payload, headers=admin_headers)

    assert response.status_code == 201
    assert response.json()["category"] == "workshop"


def test_create_event_unauthenticated_returns_401(client):
    response = client.post("/api/events", json=_event_payload())

    assert response.status_code == 401


def test_create_event_regular_user_returns_403(client, user_headers):
    response = client.post("/api/events", json=_event_payload(), headers=user_headers)

    assert response.status_code == 403


def test_create_event_duplicate_event_code_returns_409(client, admin_headers):
    first = client.post(
        "/api/events",
        json=_event_payload(event_code="EVT-DUP-1"),
        headers=admin_headers,
    )
    assert first.status_code == 201

    second = client.post(
        "/api/events",
        json=_event_payload(event_code="EVT-DUP-1", name="Different Name"),
        headers=admin_headers,
    )

    assert second.status_code == 409
    detail = second.json()["detail"].lower()
    assert "event_code" in detail or "already" in detail


@pytest.mark.parametrize(
    "overrides",
    [
        {"event_code": "   "},
        {"name": "   "},
        {"venue": "   "},
        {"category": "   "},
        {"ticket_price": -10.00},
        {"seats_available": -1},
        {"seats_available": True},
        {"seats_available": 10.5},
    ],
)
def test_create_event_invalid_payloads_return_422(client, admin_headers, overrides):
    response = client.post(
        "/api/events",
        json=_event_payload(**overrides),
        headers=admin_headers,
    )

    assert response.status_code == 422
