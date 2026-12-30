"""Public portfolio content API: profile, projects, work, skills and uploads."""
import re
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from pymongo.database import Database

from app.config import settings
from app.data import PROFILE_FIELDS, SKILLS, SOCIALS
from app.database import get_db
from app.schemas import CoreSkillOut, ProfileOut, ProjectOut, SkillOut, WorkOut

router = APIRouter(prefix="/api", tags=["content"])

PROFILE_KEYS = ("profile_email", "profile_phone", "profile_photo")


def get_profile_overrides(db: Database) -> dict[str, str]:
    rows = db.settings.find({"_id": {"$in": list(PROFILE_KEYS)}})
    return {row["_id"]: row.get("value", "") for row in rows}


WHATSAPP_TEXT = "?text=Hii..%20%20I'm%20interested%20to%20hire%20you"


def whatsapp_url_for(phone: str) -> str:
    digits = "".join(ch for ch in phone if ch.isdigit())
    return f"https://wa.me/+{digits}/{WHATSAPP_TEXT}" if digits else ""


def build_profile_fields(db: Database) -> dict:
    fields = dict(PROFILE_FIELDS)
    overrides = get_profile_overrides(db)
    if overrides.get("profile_email"):
        fields["email"] = overrides["profile_email"]
    if overrides.get("profile_phone"):
        fields["phone"] = overrides["profile_phone"]
    if "profile_photo" in overrides:
        fields["photo"] = overrides["profile_photo"]
    fields["whatsapp"] = whatsapp_url_for(fields["phone"])
    return fields


def list_projects(db: Database) -> list[ProjectOut]:
    rows = db.projects.find().sort([("sort_order", 1), ("_id", 1)])
    return [
        ProjectOut(
            id=str(row["_id"]),
            title=row.get("title", ""),
            description=row.get("description", ""),
            href=row.get("href", ""),
            image=row.get("image", ""),
            tag=row.get("tag", ""),
            sort_order=row.get("sort_order", 0),
        )
        for row in rows
    ]


def list_work(db: Database) -> list[WorkOut]:
    rows = db.work.find().sort([("sort_order", 1), ("_id", 1)])
    return [
        WorkOut(
            id=str(row["_id"]),
            kind=row.get("kind", "Internship"),
            role=row.get("role", ""),
            company=row.get("company", ""),
            location=row.get("location", ""),
            start_date=row.get("start_date", ""),
            end_date=row.get("end_date", ""),
            description=row.get("description", ""),
            sort_order=row.get("sort_order", 0),
        )
        for row in rows
    ]


def list_core_skills(db: Database) -> list[CoreSkillOut]:
    rows = db.core_skills.find().sort([("sort_order", 1), ("_id", 1)])
    return [
        CoreSkillOut(
            id=str(row["_id"]),
            name=row.get("name", ""),
            sort_order=row.get("sort_order", 0),
        )
        for row in rows
    ]


@router.get("/profile", response_model=ProfileOut)
def get_profile(db: Database = Depends(get_db)) -> ProfileOut:
    return ProfileOut(
        **build_profile_fields(db),
        socials=SOCIALS,
        projects=list_projects(db),
        skills=SKILLS,
    )


@router.get("/projects", response_model=list[ProjectOut])
def get_projects(db: Database = Depends(get_db)) -> list[ProjectOut]:
    return list_projects(db)


@router.get("/work", response_model=list[WorkOut])
def get_work(db: Database = Depends(get_db)) -> list[WorkOut]:
    return list_work(db)


@router.get("/core-skills", response_model=list[CoreSkillOut])
def get_core_skills(db: Database = Depends(get_db)) -> list[CoreSkillOut]:
    return list_core_skills(db)


@router.get("/skills", response_model=list[SkillOut])
def get_skills() -> list[SkillOut]:
    return SKILLS


_SAFE_FILENAME = re.compile(r"^[A-Za-z0-9._-]+$")


@router.get("/uploads/{filename}")
def get_upload(filename: str) -> FileResponse:
    """Serve an uploaded file (local-disk fallback when Cloudinary is off)."""
    if not _SAFE_FILENAME.match(filename) or ".." in filename:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File not found.")
    upload_dir = Path(settings.UPLOAD_DIR).resolve()
    path = (upload_dir / filename).resolve()
    if upload_dir not in path.parents or not path.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File not found.")
    return FileResponse(
        path,
        headers={"Cache-Control": "public, max-age=3600"},
    )
