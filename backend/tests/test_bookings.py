from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest
from sqlalchemy import text


def _create_event(client, admin_headers, **overrides) -> dict:
    future_dt = (datetime.now(timezone.utc) + timedelta(days=7)).isoformat()
    payload = {
        "event_code": "EVT-BOOK-1",
        "name": "Symphony Under Stars",
        "venue": "Open Air Amphitheatre",
        "category": "concert",
        "date_time": future_dt,
        "ticket_price": "49.50",
        "seats_available": 10,
    }
    payload.update(overrides)
    resp = client.post("/api/events", json=payload, headers=admin_headers)
    assert resp.status_code == 201, resp.text
    return resp.json()


def test_book_tickets_returns_201_with_snapshotted_total_price(
    client, admin_headers, user_headers
):
    event = _create_event(client, admin_headers, ticket_price="49.50", seats_available=10)

    response = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 2},
        headers=user_headers,
    )

    assert response.status_code == 201
    data = response.json()
    assert isinstance(data["id"], int)
    assert isinstance(data["user_id"], int)
    assert data["event_id"] == event["id"]
    assert data["tickets"] == 2
    assert Decimal(str(data["total_price"])) == Decimal("99.00")
    booked_at = datetime.fromisoformat(data["booked_at"].replace("Z", "+00:00"))
    assert booked_at.tzinfo is not None
    assert data["status"] == "confirmed"


def test_book_tickets_decrements_seats_available(client, admin_headers, user_headers):
    event = _create_event(client, admin_headers, seats_available=10)

    response = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 3},
        headers=user_headers,
    )
    assert response.status_code == 201

    events = client.get("/api/events", headers=user_headers).json()
    assert events[0]["seats_available"] == 7


def test_booking_price_snapshot_unaffected_by_later_price_update(
    client, db_session, admin_headers, user_headers
):
    event = _create_event(
        client,
        admin_headers,
        event_code="EVT-SNAP-1",
        ticket_price="50.00",
        seats_available=10,
    )

    book_resp = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 2},
        headers=user_headers,
    )
    assert book_resp.status_code == 201
    booking_id = book_resp.json()["id"]
    assert Decimal(str(book_resp.json()["total_price"])) == Decimal("100.00")

    update_resp = client.put(
        f"/api/events/{event['id']}",
        json={
            "event_code": event["event_code"],
            "name": event["name"],
            "venue": event["venue"],
            "category": event["category"],
            "date_time": event["date_time"],
            "ticket_price": "120.00",
            "seats_available": 8,
        },
        headers=admin_headers,
    )
    assert update_resp.status_code == 200

    stored_total = db_session.execute(
        text("SELECT total_price FROM bookings WHERE id = :id"),
        {"id": booking_id},
    ).scalar_one()
    assert Decimal(str(stored_total)) == Decimal("100.00")


def test_book_more_than_available_or_sold_out_returns_409_and_preserves_seats(
    client, db_session, admin_headers, user_headers
):
    event = _create_event(
        client, admin_headers, event_code="EVT-CAP-1", seats_available=3
    )

    first = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 2},
        headers=user_headers,
    )
    assert first.status_code == 201

    overbook = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 2},
        headers=user_headers,
    )
    assert overbook.status_code == 409

    seats_after_overbook = db_session.execute(
        text("SELECT seats_available FROM events WHERE id = :id"),
        {"id": event["id"]},
    ).scalar_one()
    assert seats_after_overbook == 1

    last_seat = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 1},
        headers=user_headers,
    )
    assert last_seat.status_code == 201

    sold_out = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 1},
        headers=user_headers,
    )
    assert sold_out.status_code == 409

    seats_after_sold_out = db_session.execute(
        text("SELECT seats_available FROM events WHERE id = :id"),
        {"id": event["id"]},
    ).scalar_one()
    assert seats_after_sold_out == 0


def test_book_past_event_returns_400_and_preserves_seats(
    client, db_session, admin_headers, user_headers
):
    past_dt = (datetime.now(timezone.utc) - timedelta(hours=2)).isoformat()
    event = _create_event(
        client,
        admin_headers,
        event_code="EVT-PAST-BOOK",
        date_time=past_dt,
        seats_available=5,
    )

    response = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 1},
        headers=user_headers,
    )

    assert response.status_code == 400
    seats = db_session.execute(
        text("SELECT seats_available FROM events WHERE id = :id"),
        {"id": event["id"]},
    ).scalar_one()
    assert seats == 5


def test_book_nonexistent_event_returns_404(client, user_headers):
    response = client.post(
        "/api/events/999999/book",
        json={"tickets": 1},
        headers=user_headers,
    )

    assert response.status_code == 404


def test_book_unauthenticated_returns_401(client, admin_headers):
    event = _create_event(client, admin_headers, event_code="EVT-UNAUTH-BOOK")

    response = client.post(f"/api/events/{event['id']}/book", json={"tickets": 1})

    assert response.status_code == 401


@pytest.mark.parametrize("tickets", [0, -1, True, 1.5, "2"])
def test_book_invalid_tickets_returns_422(client, admin_headers, user_headers, tickets):
    event = _create_event(client, admin_headers, event_code="EVT-INV-TIX")

    response = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": tickets},
        headers=user_headers,
    )

    assert response.status_code == 422
