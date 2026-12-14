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


def test_otp_signup_happy_path_and_login(client, db_session):
    send_resp = client.post(
        "/api/auth/signup/send-otp",
        json={
            "name": "OTP User",
            "email": "OtpUser@Example.com",
            "password": "OtpPassword123",
        },
    )
    assert send_resp.status_code == 200
    send_data = send_resp.json()
    assert send_data["message"] == "OTP sent successfully"
    assert send_data["expires_in_seconds"] == 300
    demo_otp = send_data["demo_otp"]
    assert len(demo_otp) == 6 and demo_otp.isdigit()

    # Stored OTP must be hashed, not plaintext
    code_hash = db_session.execute(
        text("SELECT code_hash FROM otp_codes WHERE email = :email"),
        {"email": "otpuser@example.com"},
    ).scalar_one()
    assert code_hash != demo_otp

    verify_resp = client.post(
        "/api/auth/signup/verify",
        json={
            "name": "OTP User",
            "email": "otpuser@example.com",
            "password": "OtpPassword123",
            "otp": demo_otp,
        },
    )
    assert verify_resp.status_code == 201
    verify_data = verify_resp.json()
    assert verify_data["token_type"] == "bearer"
    assert verify_data["user"]["email"] == "otpuser@example.com"
    assert verify_data["user"]["role"] == "user"

    login_resp = client.post(
        "/api/auth/login",
        json={"email": "otpuser@example.com", "password": "OtpPassword123"},
    )
    assert login_resp.status_code == 200


def test_otp_signup_rejects_invalid_and_expired_otp(client, db_session):
    send_resp = client.post(
        "/api/auth/signup/send-otp",
        json={
            "name": "Bad OTP",
            "email": "badotp@example.com",
            "password": "OtpPassword123",
        },
    )
    assert send_resp.status_code == 200
    demo_otp = send_resp.json()["demo_otp"]
    wrong_otp = "000000" if demo_otp != "000000" else "999999"

    wrong_resp = client.post(
        "/api/auth/signup/verify",
        json={
            "name": "Bad OTP",
            "email": "badotp@example.com",
            "password": "OtpPassword123",
            "otp": wrong_otp,
        },
    )
    assert wrong_resp.status_code == 400

    # Expire the OTP in DB
    db_session.execute(
        text("UPDATE otp_codes SET expires_at = :past WHERE email = :email"),
        {
            "past": datetime.now(timezone.utc) - timedelta(minutes=1),
            "email": "badotp@example.com",
        },
    )
    db_session.commit()

    expired_resp = client.post(
        "/api/auth/signup/verify",
        json={
            "name": "Bad OTP",
            "email": "badotp@example.com",
            "password": "OtpPassword123",
            "otp": demo_otp,
        },
    )
    assert expired_resp.status_code == 400


def test_otp_signup_rejects_duplicate_email(client):
    _register_user(client, email="existing@example.com")

    resp = client.post(
        "/api/auth/signup/send-otp",
        json={
            "name": "Dup User",
            "email": "existing@example.com",
            "password": "OtpPassword123",
        },
    )
    assert resp.status_code == 409


def test_forgot_password_otp_reset_flow(client):
    _register_user(client, email="resetme@example.com", password="OldPassword123")

    missing_resp = client.post(
        "/api/auth/forgot-password/send-otp",
        json={"email": "nobody@example.com"},
    )
    assert missing_resp.status_code == 404
    assert missing_resp.json()["detail"] == "No account found with this email"

    send_resp = client.post(
        "/api/auth/forgot-password/send-otp",
        json={"email": "ResetMe@Example.com"},
    )
    assert send_resp.status_code == 200
    demo_otp = send_resp.json()["demo_otp"]

    reset_resp = client.post(
        "/api/auth/forgot-password/reset",
        json={
            "email": "resetme@example.com",
            "otp": demo_otp,
            "new_password": "NewPassword456",
        },
    )
    assert reset_resp.status_code == 200
    assert reset_resp.json()["message"] == "Password updated successfully"

    old_login = client.post(
        "/api/auth/login",
        json={"email": "resetme@example.com", "password": "OldPassword123"},
    )
    assert old_login.status_code == 401

    new_login = client.post(
        "/api/auth/login",
        json={"email": "resetme@example.com", "password": "NewPassword456"},
    )
    assert new_login.status_code == 200
