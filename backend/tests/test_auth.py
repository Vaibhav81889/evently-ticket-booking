import pytest
from sqlalchemy import text


def test_register_success_returns_201_and_hides_password(client):
    payload = {
        "name": "Alice Smith",
        "email": "Alice.Smith@Example.com",
        "password": "StrongPassword123",
    }

    response = client.post("/api/auth/register", json=payload)

    assert response.status_code == 201
    data = response.json()
    assert isinstance(data["id"], int)
    assert data["name"] == "Alice Smith"
    assert data["email"] == "alice.smith@example.com"
    assert data["role"] == "user"
    assert "created_at" in data
    assert "password" not in data
    assert "password_hash" not in data


def test_register_stores_hashed_password_in_database(client, db_session):
    raw_password = "MySecretPassword1"
    payload = {
        "name": "Bob Jones",
        "email": "bob@example.com",
        "password": raw_password,
    }

    response = client.post("/api/auth/register", json=payload)

    assert response.status_code == 201
    password_hash = db_session.execute(
        text("SELECT password_hash FROM users WHERE email = :email"),
        {"email": "bob@example.com"},
    ).scalar_one()
    assert password_hash
    assert password_hash != raw_password
    assert len(password_hash) > 20


def test_register_ignores_role_in_payload_to_prevent_privilege_escalation(client):
    payload = {
        "name": "Eve",
        "email": "eve@example.com",
        "password": "StrongPassword123",
        "role": "admin",
    }

    response = client.post("/api/auth/register", json=payload)

    assert response.status_code == 201
    assert response.json()["role"] == "user"


def test_register_duplicate_email_case_insensitive_returns_409(client):
    first_payload = {
        "name": "Alice",
        "email": "Alice@Example.com",
        "password": "StrongPassword123",
    }
    second_payload = {
        "name": "Alice Two",
        "email": "alice@example.com",
        "password": "AnotherPassword123",
    }

    first_response = client.post("/api/auth/register", json=first_payload)
    assert first_response.status_code == 201

    second_response = client.post("/api/auth/register", json=second_payload)
    assert second_response.status_code == 409
    detail = second_response.json()["detail"].lower()
    assert "email" in detail or "already" in detail


@pytest.mark.parametrize(
    "payload",
    [
        {"name": "   ", "email": "valid@example.com", "password": "StrongPassword123"},
        {"name": "Valid Name", "email": "not-an-email", "password": "StrongPassword123"},
        {"name": "Valid Name", "email": "valid@example.com", "password": "short"},
    ],
)
def test_register_invalid_payloads_return_422(client, payload):
    response = client.post("/api/auth/register", json=payload)

    assert response.status_code == 422
