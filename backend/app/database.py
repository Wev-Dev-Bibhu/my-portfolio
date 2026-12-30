"""
Database engine, session factory and schema bootstrap.

SQLite by default (see app.config.settings.DATABASE_URL). The engine is built
lazily-friendly so tests can point DATABASE_URL at a temp file before importing
anything that creates tables.
"""
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker


class Base(DeclarativeBase):
    pass


def _make_engine(database_url: str):
    connect_args = {}
    if database_url.startswith("sqlite"):
        # Allow FastAPI's threadpool to share the SQLite connection check.
        connect_args["check_same_thread"] = False
        # Ensure the parent directory exists for file-backed SQLite URLs.
        path_part = database_url.split("///", 1)[-1]
        if path_part and path_part not in (":memory:", ""):
            Path(path_part).expanduser().resolve().parent.mkdir(parents=True, exist_ok=True)
    return create_engine(database_url, connect_args=connect_args, future=True, pool_pre_ping=True)


from app.config import settings  # noqa: E402

engine = _make_engine(settings.DATABASE_URL)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


def seed_projects_if_needed() -> None:
    """
    Seed the default 'Projects' entries exactly once.

    An AppSetting flag records that seeding already happened, so if the admin
    later deletes every project they do not silently reappear on restart.
    """
    from app.data import DEFAULT_PROJECTS
    from app.models import AppSetting, Project

    with SessionLocal() as db:
        if db.get(AppSetting, "projects_seeded") is not None:
            return
        if db.query(Project).count() == 0:
            for project in DEFAULT_PROJECTS:
                db.add(Project(**project))
        db.add(AppSetting(key="projects_seeded", value="1"))
        db.commit()


def init_db() -> None:
    """Create tables if they do not exist (idempotent) and seed default projects."""
    from app import models  # noqa: F401  — register ORM models on Base.metadata

    Base.metadata.create_all(bind=engine)
    seed_projects_if_needed()


def get_db():
    """FastAPI dependency yielding a scoped database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
