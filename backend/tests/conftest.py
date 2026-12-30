"""Shared pytest fixtures — an in-memory mongomock database per test session."""
import os
import tempfile
from pathlib import Path

_tmp_dir = tempfile.mkdtemp(prefix="portfolio-backend-tests-")
# mongomock:// → in-process fake MongoDB, no server needed.
os.environ["MONGODB_URI"] = "mongomock://test"
os.environ["MONGODB_DB"] = "portfolio_test"
os.environ["ENVIRONMENT"] = "test"
os.environ["UPLOAD_DIR"] = str(Path(_tmp_dir) / "uploads")
# Tests exercise the local-disk upload path by default.
os.environ["CLOUDINARY_URL"] = ""
os.environ["CLOUDINARY_CLOUD_NAME"] = ""
os.environ["CLOUDINARY_API_KEY"] = ""
os.environ["CLOUDINARY_API_SECRET"] = ""
# Keep tests deterministic: never attempt outbound email.
os.environ["SMTP_HOST"] = ""
os.environ["SMTP_USERNAME"] = ""

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.database import db, init_db  # noqa: E402
from app.main import app  # noqa: E402
from app.routers import contact as contact_router  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def _init_database():
    init_db()
    yield


@pytest.fixture(autouse=True)
def _reset_rate_limit():
    contact_router._rate_hits.clear()
    yield
    contact_router._rate_hits.clear()


@pytest.fixture()
def client():
    with TestClient(app) as test_client:
        yield test_client
