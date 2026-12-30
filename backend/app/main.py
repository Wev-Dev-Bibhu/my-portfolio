"""
Portfolio Backend — FastAPI application.

Mirrors the structure of the ai-skill-forge backend (app/main.py, config,
routers, services, tests) trimmed down to what a portfolio site needs:

  GET  /health, /api/health   health probe
  GET  /api/profile           profile + socials + projects + skills
  GET  /api/projects          projects
  GET  /api/work              internships & employment
  GET  /api/core-skills       core skills
  GET  /api/skills            skill levels
  POST /api/contact           validated + rate-limited contact form (SQLite)

  POST /api/admin/login       admin login (env-configured credentials) → bearer token
  GET/POST/PUT/DELETE
       /api/admin/projects    manage the 'Projects' items (auth required)
  GET/POST/PUT/DELETE
       /api/admin/work        manage internships & employment (auth required)
  GET/POST/PUT/DELETE
       /api/admin/core-skills manage core skills (auth required)

Run locally:  uvicorn app.main:app --reload --port 8000
"""
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

# Configure structured logging FIRST — before any other imports that might log.
from app.logging_config import configure_logging

configure_logging()

from app.config import settings  # noqa: E402
from app.database import init_db  # noqa: E402
from app.routers import admin, contact, content, health  # noqa: E402
from app.services.email import smtp_configured  # noqa: E402

import logging  # noqa: E402

logger = logging.getLogger("portfolio.main")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    logger.info("Portfolio backend starting up (env=%s)", settings.ENVIRONMENT)
    init_db()
    logger.info(
        "Database ready · contact notifications %s",
        "enabled" if smtp_configured() else "disabled (stored in DB only)",
    )
    yield
    logger.info("Portfolio backend shutting down")


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.APP_NAME,
        version="1.0.0",
        description="Contact form + portfolio content API for Bibhuti Ranjan Das.",
        lifespan=lifespan,
        docs_url="/api/docs",
        redoc_url="/api/redoc",
        openapi_url="/api/openapi.json",
    )

    origins = [origin.strip() for origin in settings.CORS_ORIGINS.split(",") if origin.strip()]
    if origins:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=origins,
            allow_credentials=False,
            allow_methods=["GET", "POST", "OPTIONS"],
            allow_headers=["*"],
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(_request: Request, exc: Exception):
        logger.exception("Unhandled server error: %s", exc)
        return JSONResponse(
            status_code=500,
            content={"detail": "Internal server error. Please try again later."},
        )

    app.include_router(health.router)
    app.include_router(content.router)
    app.include_router(contact.router)
    app.include_router(admin.router)
    return app


app = create_app()
