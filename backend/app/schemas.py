"""Pydantic request / response models."""
from datetime import datetime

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
    title: str
    description: str
    href: str
    image: str
    tag: str


class SkillOut(BaseModel):
    name: str
    level: int


class SocialOut(BaseModel):
    label: str
    href: str
    icon: str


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
    socials: list[SocialOut]
    projects: list[ProjectOut]
    skills: list[SkillOut]


class HealthOut(BaseModel):
    status: str = "healthy"
    app: str
    environment: str
    time: datetime
