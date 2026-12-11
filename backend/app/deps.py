from fastapi import HTTPException, status
from supabase import Client


def get_owned_academy(db: Client, owner_id: str) -> dict:
    """Return the authenticated educator's academy or raise 404."""
    res = (
        db.table("academies")
        .select("*")
        .eq("owner_id", owner_id)
        .limit(1)
        .execute()
    )
    if not res.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="You do not have an academy yet.",
        )
    return res.data[0]
