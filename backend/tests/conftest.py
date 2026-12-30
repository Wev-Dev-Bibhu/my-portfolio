"""Shared pytest fixtures — a throwaway SQLite database per test session."""
import os
import tempfile
from pathlib import Path

# Point the app at a temp SQLite file BEFORE importing app modules, so tests
# never touch the real backend/data/portfolio.db.
_tmp_dir = tempfile.mkdtemp(prefix="portfolio-backend-tests-")
os.environ["DATABASE_URL"] = f"sqlite:///{Path(_tmp_dir) / 'test.db'}"
os.environ["ENVIRONMENT"] = "test"
os.environ["UPLOAD_DIR"] = str(Path(_tmp_dir) / "uploads")
# Keep tests deterministic: never attempt outbound email.
os.environ["SMTP_HOST"] = ""
os.environ["SMTP_USERNAME"] = ""

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.database import Base, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.routers import contact as contact_router  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def _create_schema():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture(autouse=True)
def _reset_rate_limit():
    contact_router._rate_hits.clear()
    yield
    contact_router._rate_hits.clear()


@pytest.fixture()
def client():
    with TestClient(app) as test_client:
        yield test_client
