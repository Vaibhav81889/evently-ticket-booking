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


def _seed_sample_events(client, admin_headers) -> list[dict]:
    now = datetime.now(timezone.utc)
    samples = [
        {
            "event_code": "EVT-PAST-1",
            "name": "Past Rock Show",
            "venue": "Old Arena",
            "category": "concert",
            "date_time": (now - timedelta(days=2)).isoformat(),
            "ticket_price": "45.00",
            "seats_available": 50,
        },
        {
            "event_code": "EVT-FUT-20",
            "name": "AI Builders Conference",
            "venue": "Metro Convention Center",
            "category": "conference",
            "date_time": (now + timedelta(days=20)).isoformat(),
            "ticket_price": "199.00",
            "seats_available": 200,
        },
        {
            "event_code": "EVT-FUT-5",
            "name": "Midnight Jazz Concert",
            "venue": "Blue Note Hall",
            "category": "concert",
            "date_time": (now + timedelta(days=5)).isoformat(),
            "ticket_price": "60.00",
            "seats_available": 80,
        },
        {
            "event_code": "EVT-FUT-12",
            "name": "Acoustic Jazz Trio",
            "venue": "Blue Note Lounge",
            "category": "concert",
            "date_time": (now + timedelta(days=12)).isoformat(),
            "ticket_price": "110.00",
            "seats_available": 40,
        },
    ]
    created = []
    for sample in samples:
        resp = client.post("/api/events", json=sample, headers=admin_headers)
        assert resp.status_code == 201
        created.append(resp.json())
    return created


def test_list_events_requires_auth_and_allows_user_and_admin(
    client, user_headers, admin_headers
):
    unauth = client.get("/api/events")
    assert unauth.status_code == 401

    user_resp = client.get("/api/events", headers=user_headers)
    admin_resp = client.get("/api/events", headers=admin_headers)
    assert user_resp.status_code == 200
    assert admin_resp.status_code == 200


def test_list_events_returns_only_upcoming_ordered_by_date_time(
    client, user_headers, admin_headers
):
    _seed_sample_events(client, admin_headers)

    response = client.get("/api/events", headers=user_headers)

    assert response.status_code == 200
    codes = [item["event_code"] for item in response.json()]
    assert codes == ["EVT-FUT-5", "EVT-FUT-12", "EVT-FUT-20"]


def test_search_events_requires_auth_and_allows_regular_user(client, user_headers):
    unauth = client.get("/api/events/search")
    assert unauth.status_code == 401

    auth_resp = client.get("/api/events/search", headers=user_headers)
    assert auth_resp.status_code == 200
    assert auth_resp.json() == []


def test_search_events_filters_by_name_venue_and_category(
    client, user_headers, admin_headers
):
    _seed_sample_events(client, admin_headers)

    by_name = client.get(
        "/api/events/search", params={"name": "jazz"}, headers=user_headers
    )
    assert by_name.status_code == 200
    assert [e["event_code"] for e in by_name.json()] == [
        "EVT-FUT-5",
        "EVT-FUT-12",
    ]

    by_venue = client.get(
        "/api/events/search", params={"venue": "convention"}, headers=user_headers
    )
    assert by_venue.status_code == 200
    assert [e["event_code"] for e in by_venue.json()] == ["EVT-FUT-20"]

    by_category = client.get(
        "/api/events/search", params={"category": "  CONCERT "}, headers=user_headers
    )
    assert by_category.status_code == 200
    assert [e["event_code"] for e in by_category.json()] == [
        "EVT-FUT-5",
        "EVT-FUT-12",
    ]


def test_search_events_filters_by_date_and_price_ranges(
    client, user_headers, admin_headers
):
    created = _seed_sample_events(client, admin_headers)
    fut_5_dt = created[2]["date_time"]
    fut_12_dt = created[3]["date_time"]

    by_date = client.get(
        "/api/events/search",
        params={"date_from": fut_5_dt, "date_to": fut_12_dt},
        headers=user_headers,
    )
    assert by_date.status_code == 200
    assert [e["event_code"] for e in by_date.json()] == [
        "EVT-FUT-5",
        "EVT-FUT-12",
    ]

    by_price = client.get(
        "/api/events/search",
        params={"min_price": "60.00", "max_price": "110.00"},
        headers=user_headers,
    )
    assert by_price.status_code == 200
    assert [e["event_code"] for e in by_price.json()] == [
        "EVT-FUT-5",
        "EVT-FUT-12",
    ]


def test_search_events_combined_filters_and_empty_results(
    client, user_headers, admin_headers
):
    _seed_sample_events(client, admin_headers)

    combined = client.get(
        "/api/events/search",
        params={"category": "concert", "max_price": "80.00", "venue": "blue note"},
        headers=user_headers,
    )
    assert combined.status_code == 200
    assert [e["event_code"] for e in combined.json()] == ["EVT-FUT-5"]

    no_match = client.get(
        "/api/events/search",
        params={"name": "nonexistent-event-xyz"},
        headers=user_headers,
    )
    assert no_match.status_code == 200
    assert no_match.json() == []


@pytest.mark.parametrize(
    "params",
    [
        {"min_price": "-1.00"},
        {"max_price": "-5.00"},
        {"min_price": "100.00", "max_price": "50.00"},
        {
            "date_from": (datetime.now(timezone.utc) + timedelta(days=10)).isoformat(),
            "date_to": (datetime.now(timezone.utc) + timedelta(days=2)).isoformat(),
        },
    ],
)
def test_search_events_invalid_params_return_422(client, user_headers, params):
    response = client.get("/api/events/search", params=params, headers=user_headers)

    assert response.status_code == 422


def test_admin_updates_event_returns_200_and_persists(
    client, admin_headers, user_headers
):
    created = client.post(
        "/api/events",
        json=_event_payload(event_code="EVT-UPD-1"),
        headers=admin_headers,
    ).json()
    new_dt = (datetime.now(timezone.utc) + timedelta(days=30)).isoformat()
    update_payload = {
        "event_code": "EVT-UPD-1-NEW",
        "name": "Updated Jazz Gala",
        "venue": "Grand Symphony Hall",
        "category": "  Orchestra ",
        "date_time": new_dt,
        "ticket_price": "125.00",
        "seats_available": 250,
    }

    response = client.put(
        f"/api/events/{created['id']}", json=update_payload, headers=admin_headers
    )

    assert response.status_code == 200
    data = response.json()
    assert data["id"] == created["id"]
    assert data["event_code"] == "EVT-UPD-1-NEW"
    assert data["name"] == "Updated Jazz Gala"
    assert data["venue"] == "Grand Symphony Hall"
    assert data["category"] == "orchestra"
    assert Decimal(str(data["ticket_price"])) == Decimal("125.00")
    assert data["seats_available"] == 250

    listed = client.get("/api/events", headers=user_headers).json()
    assert len(listed) == 1
    assert listed[0]["event_code"] == "EVT-UPD-1-NEW"


def test_admin_update_event_keeping_own_event_code_succeeds(client, admin_headers):
    created = client.post(
        "/api/events",
        json=_event_payload(event_code="EVT-SAME-CODE"),
        headers=admin_headers,
    ).json()

    response = client.put(
        f"/api/events/{created['id']}",
        json=_event_payload(event_code="EVT-SAME-CODE", name="Renamed Event"),
        headers=admin_headers,
    )

    assert response.status_code == 200
    assert response.json()["event_code"] == "EVT-SAME-CODE"
    assert response.json()["name"] == "Renamed Event"


def test_admin_update_event_colliding_event_code_returns_409(client, admin_headers):
    first = client.post(
        "/api/events",
        json=_event_payload(event_code="EVT-ONE"),
        headers=admin_headers,
    ).json()
    second = client.post(
        "/api/events",
        json=_event_payload(event_code="EVT-TWO"),
        headers=admin_headers,
    ).json()

    response = client.put(
        f"/api/events/{second['id']}",
        json=_event_payload(event_code=first["event_code"]),
        headers=admin_headers,
    )

    assert response.status_code == 409
    detail = response.json()["detail"].lower()
    assert "event_code" in detail or "already" in detail


def test_update_event_not_found_returns_404(client, admin_headers):
    response = client.put(
        "/api/events/999999",
        json=_event_payload(event_code="EVT-MISSING"),
        headers=admin_headers,
    )

    assert response.status_code == 404


def test_update_event_auth_and_role_guards(client, admin_headers, user_headers):
    created = client.post(
        "/api/events",
        json=_event_payload(event_code="EVT-GUARD-UPD"),
        headers=admin_headers,
    ).json()

    unauth = client.put(
        f"/api/events/{created['id']}", json=_event_payload(event_code="EVT-GUARD-UPD")
    )
    user_resp = client.put(
        f"/api/events/{created['id']}",
        json=_event_payload(event_code="EVT-GUARD-UPD"),
        headers=user_headers,
    )

    assert unauth.status_code == 401
    assert user_resp.status_code == 403


@pytest.mark.parametrize(
    "overrides",
    [
        {"event_code": "   "},
        {"name": "   "},
        {"venue": "   "},
        {"category": "   "},
        {"ticket_price": -5.00},
        {"seats_available": -1},
        {"seats_available": True},
        {"seats_available": 5.5},
    ],
)
def test_update_event_invalid_payloads_return_422(client, admin_headers, overrides):
    created = client.post(
        "/api/events",
        json=_event_payload(event_code="EVT-VAL-UPD"),
        headers=admin_headers,
    ).json()

    response = client.put(
        f"/api/events/{created['id']}",
        json=_event_payload(event_code="EVT-VAL-UPD", **overrides)
        if "event_code" not in overrides
        else _event_payload(**overrides),
        headers=admin_headers,
    )

    assert response.status_code == 422


def test_admin_deletes_event_returns_204_and_removes_event(
    client, admin_headers, user_headers
):
    created = client.post(
        "/api/events",
        json=_event_payload(event_code="EVT-DEL-1"),
        headers=admin_headers,
    ).json()

    del_resp = client.delete(f"/api/events/{created['id']}", headers=admin_headers)
    assert del_resp.status_code == 204
    assert del_resp.content == b""

    listed = client.get("/api/events", headers=user_headers).json()
    assert listed == []


def test_delete_event_not_found_returns_404(client, admin_headers):
    response = client.delete("/api/events/999999", headers=admin_headers)

    assert response.status_code == 404


def test_delete_event_auth_and_role_guards(client, admin_headers, user_headers):
    created = client.post(
        "/api/events",
        json=_event_payload(event_code="EVT-GUARD-DEL"),
        headers=admin_headers,
    ).json()

    unauth = client.delete(f"/api/events/{created['id']}")
    user_resp = client.delete(
        f"/api/events/{created['id']}", headers=user_headers
    )

    assert unauth.status_code == 401
    assert user_resp.status_code == 403


def test_admin_adds_seats_returns_200_and_persists(client, admin_headers, user_headers):
    created = client.post(
        "/api/events",
        json=_event_payload(event_code="EVT-SEATS-1", seats_available=10),
        headers=admin_headers,
    ).json()

    response = client.patch(
        f"/api/events/{created['id']}/seats",
        json={"additional_seats": 15},
        headers=admin_headers,
    )

    assert response.status_code == 200
    assert response.json()["seats_available"] == 25

    listed = client.get("/api/events", headers=user_headers).json()
    assert listed[0]["seats_available"] == 25


def test_add_seats_nonexistent_event_returns_404(client, admin_headers):
    response = client.patch(
        "/api/events/999999/seats",
        json={"additional_seats": 10},
        headers=admin_headers,
    )

    assert response.status_code == 404


def test_add_seats_auth_and_role_guards(client, admin_headers, user_headers):
    created = client.post(
        "/api/events",
        json=_event_payload(event_code="EVT-SEATS-GUARD"),
        headers=admin_headers,
    ).json()

    unauth = client.patch(
        f"/api/events/{created['id']}/seats", json={"additional_seats": 5}
    )
    user_resp = client.patch(
        f"/api/events/{created['id']}/seats",
        json={"additional_seats": 5},
        headers=user_headers,
    )

    assert unauth.status_code == 401
    assert user_resp.status_code == 403


@pytest.mark.parametrize("additional_seats", [0, -5, True, 2.5, "5"])
def test_add_seats_invalid_values_return_422(client, admin_headers, additional_seats):
    created = client.post(
        "/api/events",
        json=_event_payload(event_code="EVT-SEATS-VAL"),
        headers=admin_headers,
    ).json()

    response = client.patch(
        f"/api/events/{created['id']}/seats",
        json={"additional_seats": additional_seats},
        headers=admin_headers,
    )

    assert response.status_code == 422
