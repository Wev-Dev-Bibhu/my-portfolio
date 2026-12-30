"""
Optional outbound email notification for contact-form submissions.

If SMTP_HOST is not configured, notifications are skipped (the submission is
still persisted in the database). No credentials are hardcoded — configure via
environment variables (SMTP_HOST, SMTP_PORT, SMTP_USERNAME, SMTP_PASSWORD,
SMTP_FROM_EMAIL) in backend/.env or the deployment environment.
"""
import logging
import smtplib
from email.message import EmailMessage

from app.config import settings

logger = logging.getLogger("portfolio.email")


def smtp_configured() -> bool:
    return bool(settings.SMTP_HOST and settings.SMTP_FROM_EMAIL)


def send_contact_notification(name: str, email: str, message: str) -> bool:
    """Best-effort notification email. Returns True when sent, False otherwise."""
    if not smtp_configured():
        return False

    mail = EmailMessage()
    mail["Subject"] = f"Portfolio contact from {name}"
    mail["From"] = settings.SMTP_FROM_EMAIL
    mail["To"] = settings.CONTACT_TO_EMAIL
    mail["Reply-To"] = email
    mail.set_content(f"Name: {name}\nEmail: {email}\n\n{message}\n")

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as server:
            if settings.SMTP_STARTTLS:
                server.starttls()
            if settings.SMTP_USERNAME:
                server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
            server.send_message(mail)
        logger.info("Contact notification email sent to %s", settings.CONTACT_TO_EMAIL)
        return True
    except Exception:
        # Never fail the request because the optional email step failed — the
        # message is already stored in the database.
        logger.exception("Failed to send contact notification email")
        return False
