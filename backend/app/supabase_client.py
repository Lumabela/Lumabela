from dataclasses import dataclass
from functools import lru_cache
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from supabase import Client, create_client

from app.config import settings

bearer_scheme = HTTPBearer(auto_error=False)


@dataclass(frozen=True)
class CurrentUser:
    id: str
    email: str | None
    token: str


@lru_cache(maxsize=1)
def _get_jwk_client() -> jwt.PyJWKClient:
    jwks_url = f"{settings.supabase_url.rstrip('/')}/auth/v1/.well-known/jwks.json"
    return jwt.PyJWKClient(jwks_url)


def _decode_supabase_jwt(token: str) -> dict:
    header = jwt.get_unverified_header(token)
    alg = header.get("alg", "")

    if alg == "HS256":
        if not settings.supabase_jwt_secret:
            raise jwt.InvalidTokenError("HS256 token received but SUPABASE_JWT_SECRET is not set.")
        return jwt.decode(
            token,
            settings.supabase_jwt_secret,
            algorithms=["HS256"],
            audience="authenticated",
        )

    signing_key = _get_jwk_client().get_signing_key_from_jwt(token).key
    return jwt.decode(
        token,
        signing_key,
        algorithms=["ES256", "RS256"],
        audience="authenticated",
    )


def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
) -> CurrentUser:
    """Validate Supabase JWT (JWKS ES256/RS256 or legacy HS256) and return user."""
    if not credentials or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid authorization header.",
        )

    token = credentials.credentials
    try:
        payload = _decode_supabase_jwt(token)
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token.",
        ) from exc

    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token missing subject claim.",
        )

    return CurrentUser(id=user_id, email=payload.get("email"), token=token)


def get_user_supabase(user: Annotated[CurrentUser, Depends(get_current_user)]) -> Client:
    """Supabase client scoped to the user's JWT so Postgres RLS is enforced."""
    client = create_client(settings.supabase_url, settings.supabase_anon_key)
    client.postgrest.auth(user.token)
    return client


def get_anon_supabase() -> Client:
    """Unauthenticated Supabase client for public academy/course reads."""
    return create_client(settings.supabase_url, settings.supabase_anon_key)


def get_admin_supabase() -> Client:
    """Service-role client; use ONLY for audited server-only operations (e.g. signed URLs)."""
    return create_client(settings.supabase_url, settings.supabase_service_role_key)
