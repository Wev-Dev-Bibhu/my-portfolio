"""Admin API: login + manage projects, work, core skills, profile and uploads.

All routes except /login require `Authorization: Bearer <token>` from
POST /api/admin/login.
"""
from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile, status
from pymongo.database import Database

from app.config import settings
from app.data import PROFILE_FIELDS
from app.database import get_db
from app.routers.content import get_profile_overrides, whatsapp_url_for
from app.schemas import (
    AdminProfileOut,
    AdminProfileUpdate,
    CoreSkillCreate,
    CoreSkillOut,
    CoreSkillUpdate,
    LoginRequest,
    ProjectCreate,
    ProjectOut,
    ProjectUpdate,
    TokenResponse,
    UploadResponse,
    WorkCreate,
    WorkOut,
    WorkUpdate,
)
from app.services import media
from app.services.auth import (
    create_access_token,
    require_admin,
    verify_credentials,
)

router = APIRouter(prefix="/api/admin", tags=["admin"])


def _oid(value: str, label: str) -> ObjectId:
    try:
        return ObjectId(value)
    except (InvalidId, TypeError):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"{label} not found.")


# ── Auth ─────────────────────────────────────────────────────────────────────


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest) -> TokenResponse:
    if not verify_credentials(payload.username, payload.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password.",
        )
    token, expires_in = create_access_token(payload.username)
    return TokenResponse(access_token=token, expires_in=expires_in)


# ── Projects ─────────────────────────────────────────────────────────────────


def _project_out(row: dict) -> ProjectOut:
    return ProjectOut(
        id=str(row["_id"]),
        title=row.get("title", ""),
        description=row.get("description", ""),
        href=row.get("href", ""),
        image=row.get("image", ""),
        tag=row.get("tag", ""),
        sort_order=row.get("sort_order", 0),
    )


@router.get("/projects", response_model=list[ProjectOut])
def admin_list_projects(
    db: Database = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> list[ProjectOut]:
    rows = db.projects.find().sort([("sort_order", 1), ("_id", 1)])
    return [_project_out(row) for row in rows]


@router.post("/projects", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def admin_create_project(
    payload: ProjectCreate,
    db: Database = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> ProjectOut:
    result = db.projects.insert_one(payload.model_dump())
    row = db.projects.find_one({"_id": result.inserted_id})
    assert row is not None
    return _project_out(row)


@router.put("/projects/{project_id}", response_model=ProjectOut)
def admin_update_project(
    project_id: str,
    payload: ProjectUpdate,
    db: Database = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> ProjectOut:
    oid = _oid(project_id, "Project")
    row = db.projects.find_one_and_update(
        {"_id": oid},
        {"$set": payload.model_dump()},
        return_document=True,
    )
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")
    return _project_out(row)


@router.delete("/projects/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_project(
    project_id: str,
    db: Database = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> Response:
    oid = _oid(project_id, "Project")
    result = db.projects.delete_one({"_id": oid})
    if result.deleted_count == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ── Work experience (internships & employment) ──────────────────────────────


def _work_out(row: dict) -> WorkOut:
    return WorkOut(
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


@router.get("/work", response_model=list[WorkOut])
def admin_list_work(
    db: Database = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> list[WorkOut]:
    rows = db.work.find().sort([("sort_order", 1), ("_id", 1)])
    return [_work_out(row) for row in rows]


@router.post("/work", response_model=WorkOut, status_code=status.HTTP_201_CREATED)
def admin_create_work(
    payload: WorkCreate,
    db: Database = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> WorkOut:
    result = db.work.insert_one(payload.model_dump())
    row = db.work.find_one({"_id": result.inserted_id})
    assert row is not None
    return _work_out(row)


@router.put("/work/{work_id}", response_model=WorkOut)
def admin_update_work(
    work_id: str,
    payload: WorkUpdate,
    db: Database = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> WorkOut:
    oid = _oid(work_id, "Work entry")
    row = db.work.find_one_and_update(
        {"_id": oid},
        {"$set": payload.model_dump()},
        return_document=True,
    )
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Work entry not found.")
    return _work_out(row)


@router.delete("/work/{work_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_work(
    work_id: str,
    db: Database = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> Response:
    oid = _oid(work_id, "Work entry")
    result = db.work.delete_one({"_id": oid})
    if result.deleted_count == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Work entry not found.")
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ── Core skills ─────────────────────────────────────────────────────────────


def _skill_out(row: dict) -> CoreSkillOut:
    return CoreSkillOut(
        id=str(row["_id"]),
        name=row.get("name", ""),
        sort_order=row.get("sort_order", 0),
    )


@router.get("/core-skills", response_model=list[CoreSkillOut])
def admin_list_core_skills(
    db: Database = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> list[CoreSkillOut]:
    rows = db.core_skills.find().sort([("sort_order", 1), ("_id", 1)])
    return [_skill_out(row) for row in rows]


@router.post("/core-skills", response_model=CoreSkillOut, status_code=status.HTTP_201_CREATED)
def admin_create_core_skill(
    payload: CoreSkillCreate,
    db: Database = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> CoreSkillOut:
    result = db.core_skills.insert_one(payload.model_dump())
    row = db.core_skills.find_one({"_id": result.inserted_id})
    assert row is not None
    return _skill_out(row)


@router.put("/core-skills/{skill_id}", response_model=CoreSkillOut)
def admin_update_core_skill(
    skill_id: str,
    payload: CoreSkillUpdate,
    db: Database = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> CoreSkillOut:
    oid = _oid(skill_id, "Skill")
    row = db.core_skills.find_one_and_update(
        {"_id": oid},
        {"$set": payload.model_dump()},
        return_document=True,
    )
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Skill not found.")
    return _skill_out(row)


@router.delete("/core-skills/{skill_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_core_skill(
    skill_id: str,
    db: Database = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> Response:
    oid = _oid(skill_id, "Skill")
    result = db.core_skills.delete_one({"_id": oid})
    if result.deleted_count == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Skill not found.")
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ── Profile (email, mobile number, profile photo) ───────────────────────────


def _upsert_setting(db: Database, key: str, value: str) -> None:
    db.settings.update_one({"_id": key}, {"$set": {"value": value}}, upsert=True)


def _admin_profile(db: Database) -> AdminProfileOut:
    overrides = get_profile_overrides(db)
    email = overrides.get("profile_email") or PROFILE_FIELDS["email"]
    phone = overrides.get("profile_phone") or PROFILE_FIELDS["phone"]
    photo = overrides.get("profile_photo", PROFILE_FIELDS["photo"])
    return AdminProfileOut(email=email, phone=phone, photo=photo, whatsapp=whatsapp_url_for(phone))


@router.get("/profile", response_model=AdminProfileOut)
def admin_get_profile(
    db: Database = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> AdminProfileOut:
    return _admin_profile(db)


@router.put("/profile", response_model=AdminProfileOut)
def admin_update_profile(
    payload: AdminProfileUpdate,
    db: Database = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> AdminProfileOut:
    _upsert_setting(db, "profile_email", str(payload.email))
    _upsert_setting(db, "profile_phone", payload.phone)
    _upsert_setting(db, "profile_photo", payload.photo)
    return _admin_profile(db)


# ── Image uploads (Cloudinary, with local fallback) ─────────────────────────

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
    try:
        url = media.upload_image(data, ext)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Could not upload the image. Please try again.",
        )
    return UploadResponse(url=url)
