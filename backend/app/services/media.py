"""
Image hosting: Cloudinary in production, local disk fallback for development.

Cloudinary is configured through env vars (either CLOUDINARY_URL or
CLOUDINARY_CLOUD_NAME + CLOUDINARY_API_KEY + CLOUDINARY_API_SECRET). When none
are set, uploads are written to UPLOAD_DIR and served from /api/uploads/.
"""
import logging
import uuid
from pathlib import Path

import cloudinary
import cloudinary.uploader

from app.config import settings

logger = logging.getLogger("portfolio.media")


def cloudinary_configured() -> bool:
    return bool(
        settings.CLOUDINARY_URL
        or (
            settings.CLOUDINARY_CLOUD_NAME
            and settings.CLOUDINARY_API_KEY
            and settings.CLOUDINARY_API_SECRET
        )
    )


def _configure_cloudinary() -> None:
    if settings.CLOUDINARY_URL:
        cloudinary.config(cloudinary_url=settings.CLOUDINARY_URL, secure=True)
    else:
        cloudinary.config(
            cloud_name=settings.CLOUDINARY_CLOUD_NAME,
            api_key=settings.CLOUDINARY_API_KEY,
            api_secret=settings.CLOUDINARY_API_SECRET,
            secure=True,
        )


def upload_image(data: bytes, ext: str) -> str:
    """Store an image and return its public URL."""
    if cloudinary_configured():
        _configure_cloudinary()
        result = cloudinary.uploader.upload(
            data,
            folder="portfolio/profile",
            resource_type="image",
            public_id=f"profile-{uuid.uuid4().hex}",
            overwrite=False,
        )
        url = result.get("secure_url") or result.get("url")
        if not url:
            raise RuntimeError("Cloudinary did not return a URL")
        logger.info("Uploaded profile photo to Cloudinary")
        return str(url)

    upload_dir = Path(settings.UPLOAD_DIR)
    upload_dir.mkdir(parents=True, exist_ok=True)
    filename = f"profile-{uuid.uuid4().hex}.{ext}"
    (upload_dir / filename).write_bytes(data)
    return f"/api/uploads/{filename}"
