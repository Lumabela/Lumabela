import secrets
from datetime import datetime, timezone
from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from supabase import Client

from app.deps import get_owned_academy
from app.schemas import EnrolmentDecision
from app.supabase_client import CurrentUser, get_current_user, get_user_supabase

router = APIRouter(tags=["enrolments"])


def _generate_payment_ref() -> str:
    return f"LUM-{secrets.token_hex(2).upper()}"


def _fetch_bank_details(db: Client, academy_id: str) -> dict | None:
    res = (
        db.table("academy_bank_details")
        .select("bank_name, account_number, account_name")
        .eq("academy_id", academy_id)
        .limit(1)
        .execute()
    )
    return res.data[0] if res.data else None


@router.post("/courses/{course_id}/enrol", status_code=status.HTTP_201_CREATED)
def enrol_in_course(
    course_id: UUID,
    user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[Client, Depends(get_user_supabase)],
) -> dict:
    course_res = (
        db.table("courses")
        .select("id, academy_id, price_minor, currency, status")
        .eq("id", str(course_id))
        .eq("status", "published")
        .limit(1)
        .execute()
    )
    if not course_res.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Published course not found.")

    course = course_res.data[0]
    existing_res = (
        db.table("enrolments")
        .select("*")
        .eq("course_id", str(course_id))
        .eq("student_id", user.id)
        .limit(1)
        .execute()
    )

    if existing_res.data:
        existing = existing_res.data[0]
        if existing["status"] == "active":
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Already enrolled.")
        if existing["status"] == "pending":
            return {
                "enrolment": existing,
                "bank_details": _fetch_bank_details(db, course["academy_id"]),
            }
        # Rejected -> allow re-request back to pending with a fresh reference code
        ref = _generate_payment_ref()
        updated = (
            db.table("enrolments")
            .update({"status": "pending", "payment_reference": ref, "payment_claimed_at": None})
            .eq("id", existing["id"])
            .execute()
        )
        return {
            "enrolment": updated.data[0],
            "bank_details": _fetch_bank_details(db, course["academy_id"]),
        }

    is_free = course["price_minor"] == 0
    now_iso = datetime.now(timezone.utc).isoformat()
    payload = {
        "academy_id": course["academy_id"],
        "course_id": str(course_id),
        "student_id": user.id,
        "status": "active" if is_free else "pending",
        "payment_reference": None if is_free else _generate_payment_ref(),
        "enrolled_at": now_iso if is_free else None,
    }
    res = db.table("enrolments").insert(payload).execute()
    enrolment = res.data[0]
    return {
        "enrolment": enrolment,
        "bank_details": None if is_free else _fetch_bank_details(db, course["academy_id"]),
    }


@router.post("/enrolments/{enrolment_id}/claim-payment")
def claim_payment(
    enrolment_id: UUID,
    user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[Client, Depends(get_user_supabase)],
) -> dict:
    now_iso = datetime.now(timezone.utc).isoformat()
    res = (
        db.table("enrolments")
        .update({"payment_claimed_at": now_iso})
        .eq("id", str(enrolment_id))
        .eq("student_id", user.id)
        .eq("status", "pending")
        .execute()
    )
    if not res.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Pending enrolment not found.",
        )
    return res.data[0]


@router.get("/enrolments/me")
def list_my_enrolments(
    user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[Client, Depends(get_user_supabase)],
) -> list[dict]:
    res = (
        db.table("enrolments")
        .select("*, courses(title, slug, academies(name, slug))")
        .eq("student_id", user.id)
        .order("created_at", desc=True)
        .execute()
    )
    return res.data


@router.get("/enrolments/academy")
def list_academy_enrolments(
    user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[Client, Depends(get_user_supabase)],
    status_filter: Annotated[Literal["pending", "active", "rejected"] | None, Query(alias="status")] = None,
) -> list[dict]:
    academy = get_owned_academy(db, user.id)
    query = (
        db.table("enrolments")
        .select("*")
        .eq("academy_id", academy["id"])
        .order("created_at", desc=True)
    )
    if status_filter:
        query = query.eq("status", status_filter)
    return query.execute().data


@router.patch("/enrolments/{enrolment_id}")
def decide_enrolment(
    enrolment_id: UUID,
    body: EnrolmentDecision,
    user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[Client, Depends(get_user_supabase)],
) -> dict:
    academy = get_owned_academy(db, user.id)
    updates: dict = {"status": body.status}
    if body.status == "active":
        updates["enrolled_at"] = datetime.now(timezone.utc).isoformat()

    res = (
        db.table("enrolments")
        .update(updates)
        .eq("id", str(enrolment_id))
        .eq("academy_id", academy["id"])
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Enrolment not found.")
    return res.data[0]
