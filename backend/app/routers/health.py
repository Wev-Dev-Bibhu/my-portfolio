"""Health check endpoints (mounted at /health and /api/health)."""
from datetime import datetime, timezone

from fastapi import APIRouter

from app.config import settings
from app.schemas import HealthOut

router = APIRouter(tags=["health"])


def _health() -> HealthOut:
    return HealthOut(
        status="healthy",
        app=settings.APP_NAME,
        environment=settings.ENVIRONMENT,
        time=datetime.now(timezone.utc),
    )


@router.get("/health", response_model=HealthOut)
def health() -> HealthOut:
    return _health()


@router.get("/api/health", response_model=HealthOut)
def api_health() -> HealthOut:
    """Same health payload behind the /api prefix used by the frontend proxy."""
    return _health()
