"""Public portfolio content API: profile, projects, skills and uploaded media."""
import re
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings

from app.data import PROFILE_FIELDS, SKILLS, SOCIALS
from app.database import get_db
from app.models import AppSetting, CoreSkill, Project, WorkExperience
from app.schemas import CoreSkillOut, ProfileOut, ProjectOut, SkillOut, WorkOut

router = APIRouter(prefix="/api", tags=["content"])

PROFILE_KEYS = ("profile_email", "profile_phone", "profile_photo")


def get_profile_overrides(db: Session) -> dict[str, str]:
    rows = db.query(AppSetting).filter(AppSetting.key.in_(PROFILE_KEYS)).all()
    return {row.key: row.value for row in rows}


WHATSAPP_TEXT = "?text=Hii..%20%20I'm%20interested%20to%20hire%20you"


def whatsapp_url_for(phone: str) -> str:
    digits = "".join(ch for ch in phone if ch.isdigit())
    return f"https://wa.me/+{digits}/{WHATSAPP_TEXT}" if digits else ""


def build_profile_fields(db: Session) -> dict:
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


def list_projects(db: Session) -> list[ProjectOut]:
    rows = db.execute(select(Project).order_by(Project.sort_order, Project.id)).scalars().all()
    return [
        ProjectOut(
            id=row.id,
            title=row.title,
            description=row.description,
            href=row.href,
            image=row.image,
            tag=row.tag,
            sort_order=row.sort_order,
        )
        for row in rows
    ]


@router.get("/profile", response_model=ProfileOut)
def get_profile(db: Session = Depends(get_db)) -> ProfileOut:
    return ProfileOut(
        **build_profile_fields(db),
        socials=SOCIALS,
        projects=list_projects(db),
        skills=SKILLS,
    )


@router.get("/projects", response_model=list[ProjectOut])
def get_projects(db: Session = Depends(get_db)) -> list[ProjectOut]:
    return list_projects(db)


def list_work(db: Session) -> list[WorkOut]:
    rows = (
        db.execute(select(WorkExperience).order_by(WorkExperience.sort_order, WorkExperience.id))
        .scalars()
        .all()
    )
    return [
        WorkOut(
            id=row.id,
            kind=row.kind,
            role=row.role,
            company=row.company,
            location=row.location,
            start_date=row.start_date,
            end_date=row.end_date,
            description=row.description,
            sort_order=row.sort_order,
        )
        for row in rows
    ]


@router.get("/work", response_model=list[WorkOut])
def get_work(db: Session = Depends(get_db)) -> list[WorkOut]:
    return list_work(db)


def list_core_skills(db: Session) -> list[CoreSkillOut]:
    rows = (
        db.execute(select(CoreSkill).order_by(CoreSkill.sort_order, CoreSkill.id))
        .scalars()
        .all()
    )
    return [
        CoreSkillOut(id=row.id, name=row.name, level=row.level, sort_order=row.sort_order)
        for row in rows
    ]


@router.get("/core-skills", response_model=list[CoreSkillOut])
def get_core_skills(db: Session = Depends(get_db)) -> list[CoreSkillOut]:
    return list_core_skills(db)


@router.get("/skills", response_model=list[SkillOut])
def get_skills() -> list[SkillOut]:
    return SKILLS


_SAFE_FILENAME = re.compile(r"^[A-Za-z0-9._-]+$")


@router.get("/uploads/{filename}")
def get_upload(filename: str) -> FileResponse:
    """Serve an uploaded file (e.g. the admin-uploaded profile photo)."""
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
