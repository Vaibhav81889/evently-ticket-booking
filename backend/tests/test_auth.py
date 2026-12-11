from datetime import datetime, timedelta, timezone

import jwt
import pytest
from fastapi import HTTPException
from sqlalchemy import text

from app.core.config import settings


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


def _register_user(
    client,
    name: str = "Test User",
    email: str = "user@example.com",
    password: str = "StrongPassword123",
) -> dict:
    response = client.post(
        "/api/auth/register",
        json={"name": name, "email": email, "password": password},
    )
    assert response.status_code == 201
    return response.json()


def test_login_success_returns_jwt_and_user_metadata(client):
    created = _register_user(client, name="Dana Scully", email="dana@example.com")

    response = client.post(
        "/api/auth/login",
        json={"email": "DANA@Example.com", "password": "StrongPassword123"},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["token_type"] == "bearer"
    assert isinstance(data["access_token"], str) and len(data["access_token"]) > 20
    user = data["user"]
    assert user["id"] == created["id"]
    assert user["name"] == "Dana Scully"
    assert user["email"] == "dana@example.com"
    assert user["role"] == "user"
    assert "password" not in user
    assert "password_hash" not in user


def test_login_jwt_contains_sub_role_and_exp_claims(client):
    created = _register_user(client, email="claims@example.com")

    response = client.post(
        "/api/auth/login",
        json={"email": "claims@example.com", "password": "StrongPassword123"},
    )

    assert response.status_code == 200
    token = response.json()["access_token"]
    payload = jwt.decode(
        token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM]
    )
    assert payload["sub"] == str(created["id"])
    assert payload["role"] == "user"
    assert "exp" in payload


def test_login_wrong_password_and_unknown_email_return_consistent_401(client):
    _register_user(client, email="known@example.com", password="CorrectPassword1")

    wrong_pw_resp = client.post(
        "/api/auth/login",
        json={"email": "known@example.com", "password": "WrongPassword1"},
    )
    unknown_email_resp = client.post(
        "/api/auth/login",
        json={"email": "unknown@example.com", "password": "CorrectPassword1"},
    )

    assert wrong_pw_resp.status_code == 401
    assert unknown_email_resp.status_code == 401
    assert wrong_pw_resp.json()["detail"] == unknown_email_resp.json()["detail"]


def test_auth_me_returns_current_user_with_valid_bearer_token(client):
    created = _register_user(client, name="Me User", email="me@example.com")
    login_resp = client.post(
        "/api/auth/login",
        json={"email": "me@example.com", "password": "StrongPassword123"},
    )
    token = login_resp.json()["access_token"]

    me_resp = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert me_resp.status_code == 200
    me_data = me_resp.json()
    assert me_data["id"] == created["id"]
    assert me_data["email"] == "me@example.com"
    assert me_data["role"] == "user"
    assert "password_hash" not in me_data


def test_auth_me_rejects_missing_malformed_bad_sig_and_expired_tokens(client):
    created = _register_user(client, email="tokens@example.com")

    missing_resp = client.get("/api/auth/me")
    malformed_resp = client.get(
        "/api/auth/me", headers={"Authorization": "NotBearer abc"}
    )
    bad_sig_token = jwt.encode(
        {
            "sub": str(created["id"]),
            "role": "user",
            "exp": datetime.now(timezone.utc) + timedelta(minutes=15),
        },
        "wrong-secret-key",
        algorithm=settings.JWT_ALGORITHM,
    )
    bad_sig_resp = client.get(
        "/api/auth/me", headers={"Authorization": f"Bearer {bad_sig_token}"}
    )
    expired_token = jwt.encode(
        {
            "sub": str(created["id"]),
            "role": "user",
            "exp": datetime.now(timezone.utc) - timedelta(minutes=5),
        },
        settings.JWT_SECRET,
        algorithm=settings.JWT_ALGORITHM,
    )
    expired_resp = client.get(
        "/api/auth/me", headers={"Authorization": f"Bearer {expired_token}"}
    )

    assert missing_resp.status_code == 401
    assert malformed_resp.status_code == 401
    assert bad_sig_resp.status_code == 401
    assert expired_resp.status_code == 401


def test_require_admin_allows_admin_and_forbids_regular_user():
    from app.core.security import require_admin
    from app.models.user import User

    admin_user = User(
        id=1,
        name="Admin",
        email="admin@evently.test",
        password_hash="hashed",
        role="admin",
    )
    regular_user = User(
        id=2,
        name="Regular",
        email="user@evently.test",
        password_hash="hashed",
        role="user",
    )

    assert require_admin(current_user=admin_user) is admin_user

    with pytest.raises(HTTPException) as exc_info:
        require_admin(current_user=regular_user)
    assert exc_info.value.status_code == 403


def test_seed_admin_creates_hashed_admin_and_is_idempotent(db_session):
    from scripts.seed_admin import seed_admin

    admin_password = "AdminSecretPassword123"
    first_admin = seed_admin(
        db_session,
        name="Evently Admin",
        email="Admin@Evently.test",
        password=admin_password,
    )

    assert first_admin.role == "admin"
    assert first_admin.email == "admin@evently.test"
    assert first_admin.password_hash != admin_password

    second_admin = seed_admin(
        db_session,
        name="Evently Admin",
        email="admin@evently.test",
        password=admin_password,
    )
    assert second_admin.id == first_admin.id

    count = db_session.execute(
        text("SELECT COUNT(*) FROM users WHERE email = :email"),
        {"email": "admin@evently.test"},
    ).scalar_one()
    assert count == 1
