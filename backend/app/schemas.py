import re
from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, HttpUrl, field_validator, model_validator

SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
HEX_COLOR_RE = re.compile(r"^#[0-9A-Fa-f]{6}$")
RESERVED_SLUGS = frozenset({
    "admin", "api", "studio", "learn", "auth",
    "login", "signup", "support", "lumabela", "www", "app",
})

# Option A (Document-first): documents, slides, images, audio. No direct video uploads in v1.
ALLOWED_MIME_TYPES = frozenset({
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "text/plain",
    "image/png",
    "image/jpeg",
    "image/webp",
    "audio/mpeg",
    "audio/mp4",
})


def _validate_slug(value: str, check_reserved: bool = False) -> str:
    slug = value.strip().lower()
    if not SLUG_RE.match(slug):
        raise ValueError("Slug must contain lowercase letters, numbers, and hyphens only.")
    if check_reserved and slug in RESERVED_SLUGS:
        raise ValueError(f"Slug '{slug}' is reserved.")
    return slug


# --- Academies ---

class AcademyCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    slug: str = Field(min_length=2, max_length=60)
    description: str | None = Field(default=None, max_length=2000)
    brand_color: str | None = None

    @field_validator("slug")
    @classmethod
    def check_slug(cls, v: str) -> str:
        return _validate_slug(v, check_reserved=True)

    @field_validator("brand_color")
    @classmethod
    def check_color(cls, v: str | None) -> str | None:
        if v is not None and not HEX_COLOR_RE.match(v):
            raise ValueError("brand_color must be a 6-digit hex color like #1E40AF.")
        return v


class AcademyUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    description: str | None = Field(default=None, max_length=2000)
    logo_path: str | None = None
    brand_color: str | None = None
    status: Literal["draft", "published"] | None = None

    @field_validator("brand_color")
    @classmethod
    def check_color(cls, v: str | None) -> str | None:
        if v is not None and not HEX_COLOR_RE.match(v):
            raise ValueError("brand_color must be a 6-digit hex color like #1E40AF.")
        return v


class BankDetailsUpsert(BaseModel):
    bank_name: str = Field(min_length=2, max_length=100)
    account_number: str = Field(min_length=6, max_length=20)
    account_name: str = Field(min_length=2, max_length=120)


# --- Courses ---

class CourseCreate(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    slug: str = Field(min_length=2, max_length=80)
    description: str | None = Field(default=None, max_length=4000)
    price_minor: int = Field(default=0, ge=0)
    currency: str = Field(default="NGN", min_length=3, max_length=3)

    @field_validator("slug")
    @classmethod
    def check_slug(cls, v: str) -> str:
        return _validate_slug(v, check_reserved=False)


class CourseUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=160)
    description: str | None = Field(default=None, max_length=4000)
    price_minor: int | None = Field(default=None, ge=0)
    status: Literal["draft", "published", "archived"] | None = None


# --- Materials ---

class SignedUploadRequest(BaseModel):
    course_id: UUID
    file_name: str = Field(min_length=1, max_length=255)
    mime_type: str
    file_size_bytes: int = Field(gt=0)

    @field_validator("mime_type")
    @classmethod
    def check_mime(cls, v: str) -> str:
        if v not in ALLOWED_MIME_TYPES:
            raise ValueError(f"Unsupported file type '{v}'.")
        return v


class MaterialCreate(BaseModel):
    course_id: UUID
    title: str = Field(min_length=1, max_length=200)
    position: int = Field(default=0, ge=0)
    material_type: Literal["file", "link"]
    storage_path: str | None = None
    file_name: str | None = None
    mime_type: str | None = None
    file_size_bytes: int | None = Field(default=None, gt=0)
    external_url: HttpUrl | None = None
    scheduled_at: datetime | None = None

    @model_validator(mode="after")
    def validate_by_type(self) -> "MaterialCreate":
        if self.material_type == "file":
            if not self.storage_path or not self.file_size_bytes:
                raise ValueError("File materials require storage_path and file_size_bytes.")
        elif self.material_type == "link":
            if not self.external_url:
                raise ValueError("Link materials require external_url.")
        return self


# --- Enrolments ---

class EnrolmentDecision(BaseModel):
    status: Literal["active", "rejected"]
