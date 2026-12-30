"""Admin API: login + manage the 'Projects' projects.

All routes except /login require `Authorization: Bearer <token>` from
POST /api/admin/login.
"""
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import AppSetting, CoreSkill, Project, WorkExperience
from app.routers.content import get_profile_overrides, whatsapp_url_for
from app.schemas import (
    AdminProfileOut,
    AdminProfileUpdate,
    LoginRequest,
    ProjectCreate,
    ProjectOut,
    ProjectUpdate,
    CoreSkillCreate,
    CoreSkillOut,
    CoreSkillUpdate,
    TokenResponse,
    UploadResponse,
    WorkCreate,
    WorkOut,
    WorkUpdate,
)
from app.services.auth import (
    create_access_token,
    require_admin,
    verify_credentials,
)

router = APIRouter(prefix="/api/admin", tags=["admin"])


def _to_out(row: Project) -> ProjectOut:
    return ProjectOut(
        id=row.id,
        title=row.title,
        description=row.description,
        href=row.href,
        image=row.image,
        tag=row.tag,
        sort_order=row.sort_order,
    )


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest) -> TokenResponse:
    if not verify_credentials(payload.username, payload.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password.",
        )
    token, expires_in = create_access_token(payload.username)
    return TokenResponse(access_token=token, expires_in=expires_in)


@router.get("/projects", response_model=list[ProjectOut])
def admin_list_projects(
    db: Session = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> list[ProjectOut]:
    rows = db.execute(select(Project).order_by(Project.sort_order, Project.id)).scalars().all()
    return [_to_out(row) for row in rows]


@router.post("/projects", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def admin_create_project(
    payload: ProjectCreate,
    db: Session = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> ProjectOut:
    row = Project(**payload.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return _to_out(row)


@router.put("/projects/{project_id}", response_model=ProjectOut)
def admin_update_project(
    project_id: int,
    payload: ProjectUpdate,
    db: Session = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> ProjectOut:
    row = db.get(Project, project_id)
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")
    for field, value in payload.model_dump().items():
        setattr(row, field, value)
    db.commit()
    db.refresh(row)
    return _to_out(row)


@router.delete("/projects/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_project(
    project_id: int,
    db: Session = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> Response:
    row = db.get(Project, project_id)
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")
    db.delete(row)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ── Work experience (internships & employment) ──────────────────────────────


def _work_to_out(row: WorkExperience) -> WorkOut:
    return WorkOut(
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


@router.get("/work", response_model=list[WorkOut])
def admin_list_work(
    db: Session = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> list[WorkOut]:
    rows = (
        db.execute(select(WorkExperience).order_by(WorkExperience.sort_order, WorkExperience.id))
        .scalars()
        .all()
    )
    return [_work_to_out(row) for row in rows]


@router.post("/work", response_model=WorkOut, status_code=status.HTTP_201_CREATED)
def admin_create_work(
    payload: WorkCreate,
    db: Session = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> WorkOut:
    row = WorkExperience(**payload.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return _work_to_out(row)


@router.put("/work/{work_id}", response_model=WorkOut)
def admin_update_work(
    work_id: int,
    payload: WorkUpdate,
    db: Session = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> WorkOut:
    row = db.get(WorkExperience, work_id)
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Work entry not found.")
    for field, value in payload.model_dump().items():
        setattr(row, field, value)
    db.commit()
    db.refresh(row)
    return _work_to_out(row)


@router.delete("/work/{work_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_work(
    work_id: int,
    db: Session = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> Response:
    row = db.get(WorkExperience, work_id)
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Work entry not found.")
    db.delete(row)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ── Core skills ─────────────────────────────────────────────────────────────


def _skill_to_out(row: CoreSkill) -> CoreSkillOut:
    return CoreSkillOut(id=row.id, name=row.name, level=row.level, sort_order=row.sort_order)


@router.get("/core-skills", response_model=list[CoreSkillOut])
def admin_list_core_skills(
    db: Session = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> list[CoreSkillOut]:
    rows = (
        db.execute(select(CoreSkill).order_by(CoreSkill.sort_order, CoreSkill.id))
        .scalars()
        .all()
    )
    return [_skill_to_out(row) for row in rows]


@router.post("/core-skills", response_model=CoreSkillOut, status_code=status.HTTP_201_CREATED)
def admin_create_core_skill(
    payload: CoreSkillCreate,
    db: Session = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> CoreSkillOut:
    row = CoreSkill(**payload.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return _skill_to_out(row)


@router.put("/core-skills/{skill_id}", response_model=CoreSkillOut)
def admin_update_core_skill(
    skill_id: int,
    payload: CoreSkillUpdate,
    db: Session = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> CoreSkillOut:
    row = db.get(CoreSkill, skill_id)
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Skill not found.")
    for field, value in payload.model_dump().items():
        setattr(row, field, value)
    db.commit()
    db.refresh(row)
    return _skill_to_out(row)


@router.delete("/core-skills/{skill_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_core_skill(
    skill_id: int,
    db: Session = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> Response:
    row = db.get(CoreSkill, skill_id)
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Skill not found.")
    db.delete(row)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ── Profile (email, mobile number, profile photo) ───────────────────────────


def _upsert_setting(db: Session, key: str, value: str) -> None:
    row = db.get(AppSetting, key)
    if row is None:
        db.add(AppSetting(key=key, value=value))
    else:
        row.value = value


def _admin_profile(db: Session) -> AdminProfileOut:
    from app.data import PROFILE_FIELDS

    overrides = get_profile_overrides(db)
    email = overrides.get("profile_email") or PROFILE_FIELDS["email"]
    phone = overrides.get("profile_phone") or PROFILE_FIELDS["phone"]
    photo = overrides.get("profile_photo", PROFILE_FIELDS["photo"])
    return AdminProfileOut(email=email, phone=phone, photo=photo, whatsapp=whatsapp_url_for(phone))


@router.get("/profile", response_model=AdminProfileOut)
def admin_get_profile(
    db: Session = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> AdminProfileOut:
    return _admin_profile(db)


@router.put("/profile", response_model=AdminProfileOut)
def admin_update_profile(
    payload: AdminProfileUpdate,
    db: Session = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> AdminProfileOut:
    _upsert_setting(db, "profile_email", str(payload.email))
    _upsert_setting(db, "profile_phone", payload.phone)
    _upsert_setting(db, "profile_photo", payload.photo)
    db.commit()
    return _admin_profile(db)


# Magic-byte signatures for the image types we accept (client-supplied
# content-type / filename are never trusted).
_IMAGE_SIGNATURES: list[tuple[bytes, str]] = [
    (b"\x89PNG\r\n\x1a\n", "png"),
    (b"\xff\xd8\xff", "jpg"),
    (b"GIF87a", "gif"),
    (b"GIF89a", "gif"),
]


def _detect_image_ext(data: bytes) -> str | None:
    for signature, ext in _IMAGE_SIGNATURES:
        if data.startswith(signature):
            return ext
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    return None


@router.post("/uploads/photo", response_model=UploadResponse, status_code=status.HTTP_201_CREATED)
async def admin_upload_profile_photo(
    file: UploadFile = File(...),
    _admin: dict = Depends(require_admin),
) -> UploadResponse:
    data = await file.read(settings.MAX_UPLOAD_BYTES + 1)
    if len(data) > settings.MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Image is too large. Maximum size is {settings.MAX_UPLOAD_BYTES // (1024 * 1024)} MB.",
        )
    ext = _detect_image_ext(data)
    if ext is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Unsupported image. Please upload a PNG, JPG, GIF or WEBP file.",
        )
    upload_dir = Path(settings.UPLOAD_DIR)
    upload_dir.mkdir(parents=True, exist_ok=True)
    filename = f"profile-{uuid.uuid4().hex}.{ext}"
    (upload_dir / filename).write_bytes(data)
    return UploadResponse(url=f"/api/uploads/{filename}")
