import os
from pathlib import Path

import pytest
from dotenv import load_dotenv
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

from app.core.config import normalize_postgres_url
from app.core.database import Base

# Load backend/.env without ever printing or logging its values.
load_dotenv(Path(__file__).resolve().parents[1] / ".env")


def _get_test_database_url() -> str:
    url = os.getenv("TEST_DATABASE_URL")
    if not url:
        raise RuntimeError("TEST_DATABASE_URL must be set in backend/.env for pytest.")
    return normalize_postgres_url(url)


@pytest.fixture(scope="session")
def test_engine():
    import app.models  # noqa: F401 - ensure all SQLAlchemy models are registered

    engine = create_engine(_get_test_database_url(), pool_pre_ping=True)
    Base.metadata.create_all(bind=engine)
    with engine.begin() as conn:
        conn.execute(
            text("ALTER TABLE events ADD COLUMN IF NOT EXISTS image_url VARCHAR(500)")
        )
    yield engine
    engine.dispose()


@pytest.fixture()
def db_session(test_engine):
    TestingSessionLocal = sessionmaker(
        autocommit=False, autoflush=False, bind=test_engine
    )
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        table_names = [table.name for table in reversed(Base.metadata.sorted_tables)]
        if table_names:
            with test_engine.begin() as conn:
                conn.execute(
                    text(
                        f"TRUNCATE TABLE {', '.join(table_names)} RESTART IDENTITY CASCADE"
                    )
                )


@pytest.fixture()
def client(db_session):
    from app.core.database import get_db
    from app.main import app

    def _override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture()
def user_headers(client) -> dict[str, str]:
    reg_resp = client.post(
        "/api/auth/register",
        json={
            "name": "Regular User",
            "email": "regular@example.com",
            "password": "StrongPassword123",
        },
    )
    assert reg_resp.status_code == 201, reg_resp.text
    login_resp = client.post(
        "/api/auth/login",
        json={"email": "regular@example.com", "password": "StrongPassword123"},
    )
    assert login_resp.status_code == 200, login_resp.text
    token = login_resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def admin_headers(db_session, client) -> dict[str, str]:
    from scripts.seed_admin import seed_admin

    seed_admin(
        db_session,
        name="Admin User",
        email="admin@example.com",
        password="AdminPassword123",
    )
    login_resp = client.post(
        "/api/auth/login",
        json={"email": "admin@example.com", "password": "AdminPassword123"},
    )
    assert login_resp.status_code == 200, login_resp.text
    token = login_resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
