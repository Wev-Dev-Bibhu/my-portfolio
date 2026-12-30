from sqlalchemy import select

from app.config import settings
from app.database import SessionLocal
from app.models import ContactMessage

VALID = {
    "name": "Ada Lovelace",
    "email": "ada@example.com",
    "message": "Hello! I would love to work with you on a new project.",
}


def test_contact_stores_message(client):
    response = client.post("/api/contact", json=VALID)
    assert response.status_code == 201
    body = response.json()
    assert body["ok"] is True
    assert isinstance(body["id"], int)

    with SessionLocal() as db:
        row = db.execute(select(ContactMessage).where(ContactMessage.id == body["id"])).scalar_one()
        assert row.name == "Ada Lovelace"
        assert row.email == "ada@example.com"
        assert "new project" in row.message


def test_contact_rejects_invalid_email(client):
    response = client.post("/api/contact", json={**VALID, "email": "not-an-email"})
    assert response.status_code == 422


def test_contact_rejects_blank_and_short_fields(client):
    assert client.post("/api/contact", json={**VALID, "name": "   "}).status_code == 422
    assert client.post("/api/contact", json={**VALID, "message": "short"}).status_code == 422


def test_contact_rate_limited(client):
    limit = settings.CONTACT_RATE_LIMIT
    statuses = [client.post("/api/contact", json=VALID).status_code for _ in range(limit + 1)]
    assert statuses[:limit] == [201] * limit
    assert statuses[limit] == 429
