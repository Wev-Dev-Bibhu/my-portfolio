"""Pydantic request / response models."""
from datetime import datetime

from typing import Literal

from pydantic import BaseModel, EmailStr, Field, field_validator


class ContactCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    message: str = Field(min_length=10, max_length=5000)

    @field_validator("name", "message")
    @classmethod
    def strip_and_require(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("must not be blank")
        return cleaned


class ContactResponse(BaseModel):
    ok: bool = True
    id: int
    detail: str = "Message received. Thanks for reaching out!"


class ProjectOut(BaseModel):
    id: int
    title: str
    description: str
    href: str
    image: str
    tag: str
    sort_order: int = 0


def _clean_href(value: str) -> str:
    cleaned = value.strip()
    if not (cleaned.startswith("http://") or cleaned.startswith("https://") or cleaned.startswith("/")):
        raise ValueError("must be an http(s) URL or a site-relative path starting with /")
    return cleaned


class ProjectBase(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    description: str = Field(default="", max_length=300)
    href: str = Field(min_length=1, max_length=500)
    image: str = Field(default="", max_length=500)
    tag: str = Field(default="", max_length=60)
    sort_order: int = Field(default=0, ge=0, le=9999)

    @field_validator("title", "description", "image", "tag")
    @classmethod
    def strip_text(cls, value: str) -> str:
        return value.strip()

    @field_validator("title")
    @classmethod
    def require_title(cls, value: str) -> str:
        if not value:
            raise ValueError("must not be blank")
        return value

    @field_validator("href")
    @classmethod
    def validate_href(cls, value: str) -> str:
        return _clean_href(value)


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(ProjectBase):
    pass


class LoginRequest(BaseModel):
    username: str = Field(min_length=1, max_length=120)
    password: str = Field(min_length=1, max_length=200)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int


class WorkOut(BaseModel):
    id: int
    kind: str
    role: str
    company: str
    location: str
    start_date: str
    end_date: str
    description: str
    sort_order: int = 0


class WorkBase(BaseModel):
    kind: Literal["Internship", "Employment"] = "Internship"
    role: str = Field(min_length=1, max_length=120)
    company: str = Field(min_length=1, max_length=120)
    location: str = Field(default="", max_length=120)
    start_date: str = Field(min_length=1, max_length=40)
    end_date: str = Field(default="", max_length=40)
    description: str = Field(default="", max_length=1000)
    sort_order: int = Field(default=0, ge=0, le=9999)

    @field_validator("role", "company", "location", "start_date", "end_date", "description")
    @classmethod
    def strip_work_text(cls, value: str) -> str:
        return value.strip()

    @field_validator("role", "company", "start_date")
    @classmethod
    def require_work_fields(cls, value: str) -> str:
        if not value:
            raise ValueError("must not be blank")
        return value


class WorkCreate(WorkBase):
    pass


class WorkUpdate(WorkBase):
    pass


class CoreSkillOut(BaseModel):
    id: int
    name: str
    level: int
    sort_order: int = 0


class CoreSkillBase(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    level: int = Field(default=80, ge=0, le=100)
    sort_order: int = Field(default=0, ge=0, le=9999)

    @field_validator("name")
    @classmethod
    def strip_skill_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("must not be blank")
        return cleaned


class CoreSkillCreate(CoreSkillBase):
    pass


class CoreSkillUpdate(CoreSkillBase):
    pass


class AdminProfileOut(BaseModel):
    email: str
    phone: str
    photo: str
    whatsapp: str


class AdminProfileUpdate(BaseModel):
    email: EmailStr
    phone: str = Field(min_length=7, max_length=30)
    photo: str = Field(default="", max_length=500)

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("must not be blank")
        digits = sum(ch.isdigit() for ch in cleaned)
        if digits < 7:
            raise ValueError("must contain at least 7 digits")
        if not all(ch.isdigit() or ch in " +-()." for ch in cleaned):
            raise ValueError("contains invalid characters")
        return cleaned

    @field_validator("photo")
    @classmethod
    def validate_photo(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            return ""
        if not (
            cleaned.startswith("/")
            or cleaned.startswith("http://")
            or cleaned.startswith("https://")
        ):
            raise ValueError("must be an http(s) URL or a site-relative path starting with /")
        return cleaned


class UploadResponse(BaseModel):
    url: str


class SocialOut(BaseModel):
    label: str
    href: str
    icon: str


class SkillOut(BaseModel):
    name: str
    level: int


class ProfileOut(BaseModel):
    name: str
    short_name: str
    role: str
    email: str
    phone: str
    whatsapp: str
    resume: str
    about: str
    about_secondary: str
    photo: str
    socials: list[SocialOut]
    projects: list[ProjectOut]
    skills: list[SkillOut]


class HealthOut(BaseModel):
    status: str = "healthy"
    app: str
    environment: str
    time: datetime
