from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from supabase import Client

from app.deps import get_owned_academy
from app.schemas import CourseCreate, CourseUpdate
from app.supabase_client import CurrentUser, get_current_user, get_user_supabase

router = APIRouter(prefix="/courses", tags=["courses"])


@router.post("", status_code=status.HTTP_201_CREATED)
def create_course(
    body: CourseCreate,
    user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[Client, Depends(get_user_supabase)],
) -> dict:
    academy = get_owned_academy(db, user.id)
    payload = {
        "academy_id": academy["id"],
        "title": body.title,
        "slug": body.slug,
        "description": body.description,
        "price_minor": body.price_minor,
        "currency": body.currency.upper(),
    }
    try:
        res = db.table("courses").insert(payload).execute()
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A course with this slug already exists in your academy.",
        ) from exc
    return res.data[0]


@router.get("/mine")
def list_my_courses(
    user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[Client, Depends(get_user_supabase)],
) -> list[dict]:
    academy = get_owned_academy(db, user.id)
    res = (
        db.table("courses")
        .select("*")
        .eq("academy_id", academy["id"])
        .order("created_at", desc=True)
        .execute()
    )
    return res.data


@router.patch("/{course_id}")
def update_course(
    course_id: UUID,
    body: CourseUpdate,
    user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[Client, Depends(get_user_supabase)],
) -> dict:
    academy = get_owned_academy(db, user.id)
    existing_res = (
        db.table("courses")
        .select("*")
        .eq("id", str(course_id))
        .eq("academy_id", academy["id"])
        .limit(1)
        .execute()
    )
    if not existing_res.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found.")

    existing = existing_res.data[0]
    updates = body.model_dump(exclude_none=True)
    if not updates:
        return existing

    target_status = updates.get("status", existing["status"])
    target_price = updates.get("price_minor", existing["price_minor"])
    if target_status == "published" and target_price > 0:
        bank_res = (
            db.table("academy_bank_details")
            .select("academy_id")
            .eq("academy_id", academy["id"])
            .limit(1)
            .execute()
        )
        if not bank_res.data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Configure your academy bank details before publishing a paid course.",
            )

    res = (
        db.table("courses")
        .update(updates)
        .eq("id", str(course_id))
        .eq("academy_id", academy["id"])
        .execute()
    )
    return res.data[0]
