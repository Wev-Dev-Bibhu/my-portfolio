"""Read-only portfolio content API: /api/profile, /api/projects, /api/skills."""
from fastapi import APIRouter

from app.data import PROFILE
from app.schemas import ProfileOut, ProjectOut, SkillOut

router = APIRouter(prefix="/api", tags=["content"])


@router.get("/profile", response_model=ProfileOut)
def get_profile() -> ProfileOut:
    return PROFILE


@router.get("/projects", response_model=list[ProjectOut])
def get_projects() -> list[ProjectOut]:
    return PROFILE.projects


@router.get("/skills", response_model=list[SkillOut])
def get_skills() -> list[SkillOut]:
    return PROFILE.skills
