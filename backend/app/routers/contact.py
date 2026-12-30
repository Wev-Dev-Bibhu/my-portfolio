"""Contact form endpoint: POST /api/contact."""
import logging
import threading
import time
from collections import defaultdict, deque
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pymongo.database import Database

from app.config import settings
from app.database import get_db
from app.schemas import ContactCreate, ContactResponse
from app.services.email import send_contact_notification

logger = logging.getLogger("portfolio.contact")
router = APIRouter(prefix="/api", tags=["contact"])

# Simple in-memory sliding-window rate limit per client IP. Good enough for a
# single-process portfolio backend; swap for slowapi/Redis if it ever scales out.
_rate_lock = threading.Lock()
_rate_hits: dict[str, deque[float]] = defaultdict(deque)


def _client_ip(request: Request) -> str:
    forwarded_for = request.headers.get("x-forwarded-for")
    if forwarded_for:
        return forwarded_for.split(",")[0].strip()
    if request.headers.get("x-real-ip"):
        return request.headers["x-real-ip"].strip()
    return request.client.host if request.client else "unknown"


def _check_rate_limit(ip: str) -> None:
    now = time.monotonic()
    window = settings.CONTACT_RATE_WINDOW_SECONDS
    limit = settings.CONTACT_RATE_LIMIT
    with _rate_lock:
        hits = _rate_hits[ip]
        while hits and now - hits[0] > window:
            hits.popleft()
        if len(hits) >= limit:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many messages sent. Please try again later.",
            )
        hits.append(now)


@router.post("/contact", response_model=ContactResponse, status_code=status.HTTP_201_CREATED)
def submit_contact(
    payload: ContactCreate,
    request: Request,
    db: Database = Depends(get_db),
) -> ContactResponse:
    ip = _client_ip(request)
    _check_rate_limit(ip)

    result = db.contact_messages.insert_one(
        {
            "name": payload.name,
            "email": str(payload.email),
            "message": payload.message,
            "created_at": datetime.now(timezone.utc),
            "ip_address": ip,
        }
    )
    message_id = str(result.inserted_id)

    logger.info("Contact message #%s stored from %s", message_id, ip)

    # Optional email notification (no-op unless SMTP_* env vars are set).
    send_contact_notification(payload.name, str(payload.email), payload.message)

    return ContactResponse(id=message_id)
