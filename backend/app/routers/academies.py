from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from supabase import Client

from app.deps import get_owned_academy
from app.schemas import AcademyCreate, AcademyUpdate, BankDetailsUpsert
from app.supabase_client import (
    CurrentUser,
    get_anon_supabase,
    get_current_user,
    get_user_supabase,
)

router = APIRouter(prefix="/academies", tags=["academies"])


@router.post("", status_code=status.HTTP_201_CREATED)
def create_academy(
    body: AcademyCreate,
    user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[Client, Depends(get_user_supabase)],
) -> dict:
    plan_res = (
        db.table("plans")
        .select("id")
        .eq("name", "pilot_free")
        .eq("is_active", True)
        .limit(1)
        .execute()
    )
    if not plan_res.data:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Default pilot plan is not configured.",
        )

    payload = {
        "owner_id": user.id,
        "plan_id": plan_res.data[0]["id"],
        "name": body.name,
        "slug": body.slug,
        "description": body.description,
        "brand_color": body.brand_color,
    }
    try:
        res = db.table("academies").insert(payload).execute()
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Academy already exists for this account or slug is taken.",
        ) from exc
    return res.data[0]


@router.get("/me")
def get_my_academy(
    user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[Client, Depends(get_user_supabase)],
) -> dict:
    academy = get_owned_academy(db, user.id)
    bank_res = (
        db.table("academy_bank_details")
        .select("bank_name, account_number, account_name")
        .eq("academy_id", academy["id"])
        .limit(1)
        .execute()
    )
    return {
        **academy,
        "bank_details": bank_res.data[0] if bank_res.data else None,
    }


@router.patch("/me")
def update_my_academy(
    body: AcademyUpdate,
    user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[Client, Depends(get_user_supabase)],
) -> dict:
    academy = get_owned_academy(db, user.id)
    updates = body.model_dump(exclude_none=True)
    if not updates:
        return academy
    res = (
        db.table("academies")
        .update(updates)
        .eq("id", academy["id"])
        .execute()
    )
    return res.data[0]


@router.put("/me/bank-details")
def upsert_bank_details(
    body: BankDetailsUpsert,
    user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[Client, Depends(get_user_supabase)],
) -> dict:
    academy = get_owned_academy(db, user.id)
    payload = {
        "academy_id": academy["id"],
        **body.model_dump(),
    }
    res = (
        db.table("academy_bank_details")
        .upsert(payload, on_conflict="academy_id")
        .execute()
    )
    return res.data[0]


@router.get("/{slug}")
def get_public_academy(slug: str) -> dict:
    db = get_anon_supabase()
    res = (
        db.table("academies")
        .select("id, name, slug, description, logo_path, brand_color, status")
        .eq("slug", slug)
        .eq("status", "published")
        .limit(1)
        .execute()
    )
    if not res.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Academy not found.",
        )
    academy = res.data[0]
    courses_res = (
        db.table("courses")
        .select("id, title, slug, description, price_minor, currency")
        .eq("academy_id", academy["id"])
        .eq("status", "published")
        .order("created_at", desc=False)
        .execute()
    )
    return {**academy, "courses": courses_res.data}
