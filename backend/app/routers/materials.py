import re
from typing import Annotated
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, status
from supabase import Client

from app.deps import get_owned_academy
from app.schemas import MaterialCreate, SignedUploadRequest
from app.supabase_client import (
    CurrentUser,
    get_admin_supabase,
    get_current_user,
    get_user_supabase,
)

router = APIRouter(tags=["materials"])
BUCKET = "course-materials"


def _safe_filename(name: str) -> str:
    return re.sub(r"[^A-Za-z0-9._-]", "_", name.strip())[:120] or "file"


def _assert_owned_course(db: Client, academy_id: str, course_id: UUID) -> None:
    res = (
        db.table("courses")
        .select("id")
        .eq("id", str(course_id))
        .eq("academy_id", academy_id)
        .limit(1)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found.")


@router.post("/materials/upload-url")
def create_upload_url(
    body: SignedUploadRequest,
    user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[Client, Depends(get_user_supabase)],
) -> dict:
    academy = get_owned_academy(db, user.id)
    _assert_owned_course(db, academy["id"], body.course_id)

    plan_res = (
        db.table("plans")
        .select("storage_limit_bytes, max_file_size_bytes")
        .eq("id", academy["plan_id"])
        .limit(1)
        .execute()
    )
    plan = plan_res.data[0]

    if body.file_size_bytes > plan["max_file_size_bytes"]:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File exceeds the maximum allowed size for your plan.",
        )

    usage_res = (
        db.table("materials")
        .select("file_size_bytes")
        .eq("academy_id", academy["id"])
        .eq("material_type", "file")
        .execute()
    )
    used_bytes = sum(row["file_size_bytes"] or 0 for row in usage_res.data)
    if used_bytes + body.file_size_bytes > plan["storage_limit_bytes"]:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Academy storage quota exceeded.",
        )

    storage_path = f"{academy['id']}/{body.course_id}/{uuid4()}-{_safe_filename(body.file_name)}"
    admin_db = get_admin_supabase()
    signed = admin_db.storage.from_(BUCKET).create_signed_upload_url(storage_path)
    return {
        "storage_path": storage_path,
        "signed_url": signed["signed_url"],
        "token": signed.get("token"),
    }


@router.post("/materials", status_code=status.HTTP_201_CREATED)
def create_material(
    body: MaterialCreate,
    user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[Client, Depends(get_user_supabase)],
) -> dict:
    academy = get_owned_academy(db, user.id)
    _assert_owned_course(db, academy["id"], body.course_id)

    expected_prefix = f"{academy['id']}/{body.course_id}/"
    if body.material_type == "file" and not (body.storage_path or "").startswith(expected_prefix):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid storage path for this course.",
        )

    payload = {
        "academy_id": academy["id"],
        "course_id": str(body.course_id),
        "title": body.title,
        "position": body.position,
        "material_type": body.material_type,
        "storage_path": body.storage_path,
        "file_name": body.file_name,
        "mime_type": body.mime_type,
        "file_size_bytes": body.file_size_bytes,
        "external_url": str(body.external_url) if body.external_url else None,
        "scheduled_at": body.scheduled_at.isoformat() if body.scheduled_at else None,
    }
    res = db.table("materials").insert(payload).execute()
    return res.data[0]


@router.get("/courses/{course_id}/materials")
def list_course_materials(
    course_id: UUID,
    db: Annotated[Client, Depends(get_user_supabase)],
) -> list[dict]:
    # RLS enforces that only the academy owner or an active enrolled student sees rows.
    res = (
        db.table("materials")
        .select("*")
        .eq("course_id", str(course_id))
        .order("position", desc=False)
        .execute()
    )
    return res.data


@router.get("/materials/{material_id}/download-url")
def get_download_url(
    material_id: UUID,
    db: Annotated[Client, Depends(get_user_supabase)],
) -> dict:
    # RLS guarantees the caller is either the owner or an active enrolled student.
    res = (
        db.table("materials")
        .select("id, material_type, storage_path")
        .eq("id", str(material_id))
        .limit(1)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Material not found.")

    material = res.data[0]
    if material["material_type"] != "file" or not material["storage_path"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only file materials have a download URL.",
        )

    admin_db = get_admin_supabase()
    signed = admin_db.storage.from_(BUCKET).create_signed_url(material["storage_path"], 60)
    return {"signed_url": signed["signedURL"]}


@router.delete("/materials/{material_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_material(
    material_id: UUID,
    user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[Client, Depends(get_user_supabase)],
) -> None:
    academy = get_owned_academy(db, user.id)
    res = (
        db.table("materials")
        .select("id, material_type, storage_path")
        .eq("id", str(material_id))
        .eq("academy_id", academy["id"])
        .limit(1)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Material not found.")

    material = res.data[0]
    db.table("materials").delete().eq("id", str(material_id)).execute()
    if material["material_type"] == "file" and material["storage_path"]:
        get_admin_supabase().storage.from_(BUCKET).remove([material["storage_path"]])
