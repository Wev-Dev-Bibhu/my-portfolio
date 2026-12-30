"""
Application configuration from environment variables.
"""
from pathlib import Path

from pydantic_settings import BaseSettings

# Default SQLite file lives inside the backend package directory rather than the
# process CWD, so it never lands in a web-served tree when uvicorn is started
# from the repo root.
_DEFAULT_DB_PATH = Path(__file__).resolve().parents[1] / "data" / "portfolio.db"


class Settings(BaseSettings):
    """Runtime settings, overridable via environment variables or backend/.env."""

    APP_NAME: str = "Bibhuti Portfolio API"
    ENVIRONMENT: str = "development"  # development | production

    # --- CORS ---------------------------------------------------------------
    # Comma-separated origins allowed to call the API directly (the Docker / Vite
    # setups proxy /api through the same origin, so CORS is only needed for
    # direct cross-origin calls).
    CORS_ORIGINS: str = "http://localhost:8080,http://127.0.0.1:8080"

    # --- Storage ------------------------------------------------------------
    # SQLite by default (zero external services for a portfolio site). Swap for
    # `postgresql+psycopg://user:pass@host:5432/db` if you ever move to Postgres.
    DATABASE_URL: str = f"sqlite:///{_DEFAULT_DB_PATH}"

    # --- Contact form -------------------------------------------------------
    CONTACT_TO_EMAIL: str = "iambibhutidas@gmail.com"

    # Simple in-memory rate limit per client IP (requests per window).
    CONTACT_RATE_LIMIT: int = 5
    CONTACT_RATE_WINDOW_SECONDS: int = 600

    # Optional outbound email notification (smtp.gmail.com / any SMTP relay).
    # Left empty by default: no credentials are hardcoded, and the contact
    # endpoint still persists every submission in the database.
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USERNAME: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM_EMAIL: str = ""
    SMTP_STARTTLS: bool = True

    # Bootstrap/health endpoints do not require auth; nothing else does today.

    class Config:
        env_file = (".env", "backend/.env")
        env_file_encoding = "utf-8"
        extra = "ignore"


settings = Settings()
