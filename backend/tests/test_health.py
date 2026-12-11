from sqlalchemy import text


def test_health_check_returns_ok(client):
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_test_database_connectivity(db_session):
    result = db_session.execute(text("SELECT 1")).scalar_one()

    assert result == 1
