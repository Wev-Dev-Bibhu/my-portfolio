"""
MongoDB connection and schema bootstrap.

Uses PyMongo with the synchronous driver (FastAPI runs sync endpoints in a
threadpool, so this is simple and safe). Connection string comes from
settings.MONGODB_URI:

  • Render        → MongoDB Atlas SRV string (mongodb+srv://...)
  • docker-compose → mongodb://mongo:27017
  • tests          → mongomock://test (in-process mock, no server required)
"""
from pymongo.database import Database

from app.config import settings


def _make_client(uri: str):
    if uri.startswith("mongomock://"):
        import mongomock

        return mongomock.MongoClient()
    from pymongo import MongoClient

    return MongoClient(
        uri,
        serverSelectionTimeoutMS=8000,
        connectTimeoutMS=8000,
        tz_aware=True,
        appname="bibhuti-portfolio",
    )


client = _make_client(settings.MONGODB_URI)
db: Database = client[settings.MONGODB_DB]


def seed_projects_if_needed() -> None:
    """
    Seed the default 'Projects' entries exactly once.

    A settings document records that seeding already happened, so if the admin
    later deletes every project they do not silently reappear on restart.
    """
    from app.data import DEFAULT_PROJECTS

    if db.settings.find_one({"_id": "projects_seeded"}) is not None:
        return

    if db.projects.count_documents({}) == 0:
        for project in DEFAULT_PROJECTS:
            db.projects.insert_one(dict(project))
    db.settings.update_one(
        {"_id": "projects_seeded"},
        {"$set": {"value": "1"}},
        upsert=True,
    )


def init_db() -> None:
    """Create indexes (idempotent) and seed default projects on first start."""
    db.projects.create_index([("sort_order", 1), ("_id", 1)])
    db.work.create_index([("sort_order", 1), ("_id", 1)])
    db.core_skills.create_index([("sort_order", 1), ("_id", 1)])
    db.contact_messages.create_index([("created_at", -1)])
    seed_projects_if_needed()


def get_db() -> Database:
    """FastAPI dependency returning the MongoDB database handle."""
    return db
