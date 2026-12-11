import os
from types import SimpleNamespace
from unittest.mock import MagicMock
from uuid import uuid4

import jwt
import pytest
from fastapi.testclient import TestClient

# Provide test env vars before importing app.main
os.environ.setdefault("SUPABASE_URL", "https://example.supabase.co")
os.environ.setdefault("SUPABASE_ANON_KEY", "test-anon-key")
os.environ.setdefault("SUPABASE_SERVICE_ROLE_KEY", "test-service-role-key")
os.environ.setdefault("SUPABASE_JWT_SECRET", "test-jwt-secret-that-is-32-bytes-long!")

from app.main import app  # noqa: E402
from app.supabase_client import get_user_supabase  # noqa: E402

JWT_SECRET = os.environ["SUPABASE_JWT_SECRET"]


def _make_token(user_id: str) -> str:
    return jwt.encode(
        {"sub": user_id, "aud": "authenticated", "email": f"{user_id}@test.com"},
        JWT_SECRET,
        algorithm="HS256",
    )


def _mock_query(data: list[dict]) -> MagicMock:
    chain = MagicMock()
    for method in ("select", "insert", "update", "upsert", "delete", "eq", "limit", "order"):
        getattr(chain, method).return_value = chain
    chain.execute.return_value = SimpleNamespace(data=data)
    return chain


@pytest.fixture
def client():
    yield TestClient(app)
    app.dependency_overrides.clear()


def test_health(client: TestClient):
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


def test_unauthenticated_rejected(client: TestClient):
    assert client.get("/academies/me").status_code == 401
    assert client.get("/courses/mine").status_code == 401


def test_reserved_slug_rejected(client: TestClient):
    token = _make_token(str(uuid4()))
    app.dependency_overrides[get_user_supabase] = lambda: MagicMock()

    res = client.post(
        "/academies",
        headers={"Authorization": f"Bearer {token}"},
        json={"name": "Admin Academy", "slug": "admin"},
    )
    assert res.status_code == 422


def test_video_mime_type_rejected(client: TestClient):
    token = _make_token(str(uuid4()))
    app.dependency_overrides[get_user_supabase] = lambda: MagicMock()

    res = client.post(
        "/materials/upload-url",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "course_id": str(uuid4()),
            "file_name": "lecture.mp4",
            "mime_type": "video/mp4",
            "file_size_bytes": 1024,
        },
    )
    assert res.status_code == 422


def test_cannot_publish_paid_course_without_bank_details(client: TestClient):
    educator_id = str(uuid4())
    academy_id = str(uuid4())
    course_id = str(uuid4())
    token = _make_token(educator_id)

    db = MagicMock()
    db.table.side_effect = lambda name: {
        "academies": _mock_query([{"id": academy_id, "owner_id": educator_id}]),
        "courses": _mock_query([{"id": course_id, "academy_id": academy_id, "price_minor": 500000, "status": "draft"}]),
        "academy_bank_details": _mock_query([]),
    }[name]
    app.dependency_overrides[get_user_supabase] = lambda: db

    res = client.patch(
        f"/courses/{course_id}",
        headers={"Authorization": f"Bearer {token}"},
        json={"status": "published"},
    )
    assert res.status_code == 400
    assert "bank details" in res.json()["detail"].lower()


def test_upload_over_plan_file_limit_rejected(client: TestClient):
    educator_id = str(uuid4())
    academy_id = str(uuid4())
    course_id = str(uuid4())
    plan_id = str(uuid4())
    token = _make_token(educator_id)

    db = MagicMock()
    db.table.side_effect = lambda name: {
        "academies": _mock_query([{"id": academy_id, "owner_id": educator_id, "plan_id": plan_id}]),
        "courses": _mock_query([{"id": course_id}]),
        "plans": _mock_query([{"storage_limit_bytes": 1073741824, "max_file_size_bytes": 26214400}]),
    }[name]
    app.dependency_overrides[get_user_supabase] = lambda: db

    res = client.post(
        "/materials/upload-url",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "course_id": course_id,
            "file_name": "big.pdf",
            "mime_type": "application/pdf",
            "file_size_bytes": 30_000_000,  # > 25 MB
        },
    )
    assert res.status_code == 413


def test_cross_tenant_course_update_denied(client: TestClient):
    educator_b = str(uuid4())
    academy_b = str(uuid4())
    course_from_academy_a = str(uuid4())
    token_b = _make_token(educator_b)

    db = MagicMock()
    db.table.side_effect = lambda name: {
        "academies": _mock_query([{"id": academy_b, "owner_id": educator_b}]),
        "courses": _mock_query([]),  # RLS / academy_id filter hides Academy A's course
    }[name]
    app.dependency_overrides[get_user_supabase] = lambda: db

    res = client.patch(
        f"/courses/{course_from_academy_a}",
        headers={"Authorization": f"Bearer {token_b}"},
        json={"title": "Hijacked"},
    )
    assert res.status_code == 404
