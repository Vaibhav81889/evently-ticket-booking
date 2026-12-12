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


def _second_user_headers(client) -> dict[str, str]:
    reg_resp = client.post(
        "/api/auth/register",
        json={
            "name": "Second User",
            "email": "second@example.com",
            "password": "StrongPassword123",
        },
    )
    assert reg_resp.status_code == 201, reg_resp.text
    login_resp = client.post(
        "/api/auth/login",
        json={"email": "second@example.com", "password": "StrongPassword123"},
    )
    assert login_resp.status_code == 200, login_resp.text
    return {"Authorization": f"Bearer {login_resp.json()['access_token']}"}


def test_get_my_bookings_requires_auth_returns_401(client):
    response = client.get("/api/bookings/me")

    assert response.status_code == 401


def test_get_my_bookings_returns_only_own_bookings_ordered_desc_with_event_summary(
    client, db_session, admin_headers, user_headers
):
    other_headers = _second_user_headers(client)
    event1 = _create_event(
        client, admin_headers, event_code="EVT-HIST-1", name="First Show", seats_available=20
    )
    event2 = _create_event(
        client, admin_headers, event_code="EVT-HIST-2", name="Second Show", seats_available=20
    )

    b1 = client.post(
        f"/api/events/{event1['id']}/book", json={"tickets": 1}, headers=user_headers
    ).json()
    b2 = client.post(
        f"/api/events/{event2['id']}/book", json={"tickets": 2}, headers=user_headers
    ).json()
    # Second user's booking should never appear in first user's history
    other_booking = client.post(
        f"/api/events/{event1['id']}/book", json={"tickets": 3}, headers=other_headers
    )
    assert other_booking.status_code == 201

    # Ensure deterministic booked_at ordering (b2 strictly newer than b1)
    db_session.execute(
        text("UPDATE bookings SET booked_at = :ts WHERE id = :id"),
        {"ts": datetime.now(timezone.utc) - timedelta(minutes=10), "id": b1["id"]},
    )
    db_session.commit()

    response = client.get("/api/bookings/me", headers=user_headers)

    assert response.status_code == 200
    items = response.json()
    assert [item["id"] for item in items] == [b2["id"], b1["id"]]
    first_item = items[0]
    assert first_item["tickets"] == 2
    assert first_item["status"] == "confirmed"
    assert Decimal(str(first_item["total_price"])) == Decimal("99.00")
    assert first_item["event"] == {
        "id": event2["id"],
        "event_code": "EVT-HIST-2",
        "name": "Second Show",
        "venue": event2["venue"],
        "category": event2["category"],
        "date_time": event2["date_time"],
        "image_url": event2["image_url"],
    }


def test_get_my_bookings_returns_empty_list_when_none(client, user_headers):
    response = client.get("/api/bookings/me", headers=user_headers)

    assert response.status_code == 200
    assert response.json() == []


def test_cancel_booking_requires_auth_returns_401(client):
    response = client.delete("/api/bookings/1")

    assert response.status_code == 401


def test_owner_cancels_upcoming_booking_restores_seats_and_keeps_history(
    client, db_session, admin_headers, user_headers
):
    event = _create_event(
        client, admin_headers, event_code="EVT-CANCEL-1", seats_available=10
    )
    booking = client.post(
        f"/api/events/{event['id']}/book", json={"tickets": 4}, headers=user_headers
    ).json()

    cancel_resp = client.delete(
        f"/api/bookings/{booking['id']}", headers=user_headers
    )

    assert cancel_resp.status_code == 200
    assert cancel_resp.json()["status"] == "cancelled"

    seats = db_session.execute(
        text("SELECT seats_available FROM events WHERE id = :id"),
        {"id": event["id"]},
    ).scalar_one()
    assert seats == 10

    history = client.get("/api/bookings/me", headers=user_headers).json()
    assert len(history) == 1
    assert history[0]["id"] == booking["id"]
    assert history[0]["status"] == "cancelled"


def test_cancel_already_cancelled_booking_returns_409_without_double_restore(
    client, db_session, admin_headers, user_headers
):
    event = _create_event(
        client, admin_headers, event_code="EVT-DBL-CANCEL", seats_available=10
    )
    booking = client.post(
        f"/api/events/{event['id']}/book", json={"tickets": 3}, headers=user_headers
    ).json()

    first_cancel = client.delete(
        f"/api/bookings/{booking['id']}", headers=user_headers
    )
    assert first_cancel.status_code == 200

    second_cancel = client.delete(
        f"/api/bookings/{booking['id']}", headers=user_headers
    )
    assert second_cancel.status_code == 409

    seats = db_session.execute(
        text("SELECT seats_available FROM events WHERE id = :id"),
        {"id": event["id"]},
    ).scalar_one()
    assert seats == 10


def test_cancel_other_users_booking_returns_403_and_preserves_state(
    client, db_session, admin_headers, user_headers
):
    other_headers = _second_user_headers(client)
    event = _create_event(
        client, admin_headers, event_code="EVT-OTHER-CANCEL", seats_available=10
    )
    booking = client.post(
        f"/api/events/{event['id']}/book", json={"tickets": 2}, headers=user_headers
    ).json()

    response = client.delete(
        f"/api/bookings/{booking['id']}", headers=other_headers
    )

    assert response.status_code == 403
    status_in_db = db_session.execute(
        text("SELECT status FROM bookings WHERE id = :id"),
        {"id": booking["id"]},
    ).scalar_one()
    assert status_in_db == "confirmed"
    seats = db_session.execute(
        text("SELECT seats_available FROM events WHERE id = :id"),
        {"id": event["id"]},
    ).scalar_one()
    assert seats == 8


def test_cancel_past_event_booking_returns_400_and_preserves_state(
    client, db_session, admin_headers, user_headers
):
    event = _create_event(
        client, admin_headers, event_code="EVT-PAST-CANCEL", seats_available=10
    )
    booking = client.post(
        f"/api/events/{event['id']}/book", json={"tickets": 2}, headers=user_headers
    ).json()

    # Move event into the past after booking
    db_session.execute(
        text("UPDATE events SET date_time = :past_dt WHERE id = :id"),
        {"past_dt": datetime.now(timezone.utc) - timedelta(hours=1), "id": event["id"]},
    )
    db_session.commit()

    response = client.delete(
        f"/api/bookings/{booking['id']}", headers=user_headers
    )

    assert response.status_code == 400
    status_in_db = db_session.execute(
        text("SELECT status FROM bookings WHERE id = :id"),
        {"id": booking["id"]},
    ).scalar_one()
    assert status_in_db == "confirmed"
    seats = db_session.execute(
        text("SELECT seats_available FROM events WHERE id = :id"),
        {"id": event["id"]},
    ).scalar_one()
    assert seats == 8


def test_cancel_nonexistent_booking_returns_404(client, user_headers):
    response = client.delete("/api/bookings/999999", headers=user_headers)

    assert response.status_code == 404


def test_admin_list_all_bookings_auth_and_role_guards(client, user_headers):
    unauth = client.get("/api/bookings")
    user_resp = client.get("/api/bookings", headers=user_headers)

    assert unauth.status_code == 401
    assert user_resp.status_code == 403


def test_admin_list_all_bookings_returns_all_users_ordered_desc_with_user_and_event(
    client, db_session, admin_headers, user_headers
):
    other_headers = _second_user_headers(client)
    event1 = _create_event(
        client, admin_headers, event_code="EVT-ADM-1", name="Alpha Event", seats_available=20
    )
    event2 = _create_event(
        client, admin_headers, event_code="EVT-ADM-2", name="Beta Event", seats_available=20
    )

    b1 = client.post(
        f"/api/events/{event1['id']}/book", json={"tickets": 1}, headers=user_headers
    ).json()
    b2 = client.post(
        f"/api/events/{event2['id']}/book", json={"tickets": 2}, headers=other_headers
    ).json()

    db_session.execute(
        text("UPDATE bookings SET booked_at = :ts WHERE id = :id"),
        {"ts": datetime.now(timezone.utc) - timedelta(minutes=5), "id": b1["id"]},
    )
    db_session.commit()

    response = client.get("/api/bookings", headers=admin_headers)

    assert response.status_code == 200
    items = response.json()
    assert [item["id"] for item in items] == [b2["id"], b1["id"]]

    newest = items[0]
    assert newest["tickets"] == 2
    assert newest["status"] == "confirmed"
    assert Decimal(str(newest["total_price"])) == Decimal("99.00")
    assert newest["user"] == {
        "id": b2["user_id"],
        "name": "Second User",
        "email": "second@example.com",
    }
    assert newest["event"] == {
        "id": event2["id"],
        "event_code": "EVT-ADM-2",
        "name": "Beta Event",
        "venue": event2["venue"],
        "category": event2["category"],
        "date_time": event2["date_time"],
        "image_url": event2["image_url"],
    }


def test_admin_list_all_bookings_filters_by_event_id_and_status_and_rejects_invalid_status(
    client, admin_headers, user_headers
):
    other_headers = _second_user_headers(client)
    event1 = _create_event(
        client, admin_headers, event_code="EVT-FLT-1", seats_available=20
    )
    event2 = _create_event(
        client, admin_headers, event_code="EVT-FLT-2", seats_available=20
    )

    b1 = client.post(
        f"/api/events/{event1['id']}/book", json={"tickets": 1}, headers=user_headers
    ).json()
    b2 = client.post(
        f"/api/events/{event1['id']}/book", json={"tickets": 1}, headers=other_headers
    ).json()
    b3 = client.post(
        f"/api/events/{event2['id']}/book", json={"tickets": 1}, headers=user_headers
    ).json()

    cancel_resp = client.delete(f"/api/bookings/{b2['id']}", headers=other_headers)
    assert cancel_resp.status_code == 200

    by_event = client.get(
        "/api/bookings", params={"event_id": event1["id"]}, headers=admin_headers
    )
    assert by_event.status_code == 200
    assert {item["id"] for item in by_event.json()} == {b1["id"], b2["id"]}

    by_status = client.get(
        "/api/bookings", params={"status": "cancelled"}, headers=admin_headers
    )
    assert by_status.status_code == 200
    assert [item["id"] for item in by_status.json()] == [b2["id"]]

    combined = client.get(
        "/api/bookings",
        params={"event_id": event1["id"], "status": "confirmed"},
        headers=admin_headers,
    )
    assert combined.status_code == 200
    assert [item["id"] for item in combined.json()] == [b1["id"]]

    invalid_status = client.get(
        "/api/bookings", params={"status": "pending"}, headers=admin_headers
    )
    assert invalid_status.status_code == 422

    # Ensure b3 is still confirmed
    by_event2 = client.get(
        "/api/bookings", params={"event_id": event2["id"]}, headers=admin_headers
    )
    assert [item["id"] for item in by_event2.json()] == [b3["id"]]
