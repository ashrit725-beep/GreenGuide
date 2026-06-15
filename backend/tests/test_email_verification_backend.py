"""AGROPal iteration-3 email verification tests.

Covers: POST /api/auth/register (new flow), /api/auth/verify-email,
/api/auth/resend-code, and login 403 path for unverified users.
Reads the OTP code directly from MongoDB collection email_verifications.
"""
import os
import uuid
import asyncio
import pytest
import requests
from motor.motor_asyncio import AsyncIOMotorClient

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
API = f"{BASE_URL}/api"
MONGO_URL = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.environ.get("DB_NAME", "test_database")

DEMO_EMAIL = "demo@agropal.com"
DEMO_PASSWORD = "demo1234"


@pytest.fixture(scope="module")
def s():
    return requests.Session()


def _get_code(email: str) -> str:
    """Fetch OTP code stored by backend in email_verifications."""
    async def _fetch():
        client = AsyncIOMotorClient(MONGO_URL)
        db = client[DB_NAME]
        rec = await db.email_verifications.find_one({"email": email})
        client.close()
        return rec
    rec = asyncio.get_event_loop().run_until_complete(_fetch())
    assert rec is not None, f"no email_verifications record for {email}"
    return rec["code"]


class TestRegisterFlow:
    def test_register_returns_requires_verification(self, s):
        email = f"test_verify_{uuid.uuid4().hex[:8]}@example.com"
        r = s.post(f"{API}/auth/register",
                   json={"name": "Verify Me", "email": email, "password": "Passw0rd!"},
                   timeout=20)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body.get("requires_verification") is True
        assert body.get("email") == email
        assert "email_sent" in body
        # code was created
        code = _get_code(email)
        assert isinstance(code, str) and len(code) == 6 and code.isdigit()

    def test_unverified_login_returns_403(self, s):
        email = f"test_unverif_{uuid.uuid4().hex[:8]}@example.com"
        s.post(f"{API}/auth/register",
               json={"name": "U", "email": email, "password": "Passw0rd!"}, timeout=20)
        r = s.post(f"{API}/auth/login",
                   json={"email": email, "password": "Passw0rd!"}, timeout=20)
        assert r.status_code == 403, r.text
        detail = r.json().get("detail")
        # detail can be dict or string depending on FastAPI version
        if isinstance(detail, dict):
            assert detail.get("requires_verification") is True
            assert detail.get("email") == email

    def test_verify_email_success(self, s):
        email = f"test_verify_ok_{uuid.uuid4().hex[:8]}@example.com"
        s.post(f"{API}/auth/register",
               json={"name": "V", "email": email, "password": "Passw0rd!"}, timeout=20)
        code = _get_code(email)
        r = s.post(f"{API}/auth/verify-email",
                   json={"email": email, "code": code}, timeout=20)
        assert r.status_code == 200, r.text
        body = r.json()
        assert "token" in body and body["token"]
        assert body["user"]["email"] == email
        # now login should work
        rl = s.post(f"{API}/auth/login",
                    json={"email": email, "password": "Passw0rd!"}, timeout=20)
        assert rl.status_code == 200, rl.text
        # token works
        me = s.get(f"{API}/auth/me",
                   headers={"Authorization": f"Bearer {body['token']}"}, timeout=20)
        assert me.status_code == 200
        assert me.json()["email"] == email

    def test_verify_email_wrong_code(self, s):
        email = f"test_verify_wrong_{uuid.uuid4().hex[:8]}@example.com"
        s.post(f"{API}/auth/register",
               json={"name": "W", "email": email, "password": "Passw0rd!"}, timeout=20)
        r = s.post(f"{API}/auth/verify-email",
                   json={"email": email, "code": "000000"}, timeout=20)
        assert r.status_code == 400

    def test_resend_code(self, s):
        email = f"test_resend_{uuid.uuid4().hex[:8]}@example.com"
        s.post(f"{API}/auth/register",
               json={"name": "R", "email": email, "password": "Passw0rd!"}, timeout=20)
        r = s.post(f"{API}/auth/resend-code", json={"email": email}, timeout=20)
        assert r.status_code == 200, r.text
        assert "email_sent" in r.json()
        # a code still exists
        code = _get_code(email)
        assert len(code) == 6

    def test_resend_code_unknown_email(self, s):
        r = s.post(f"{API}/auth/resend-code",
                   json={"email": f"nobody_{uuid.uuid4().hex[:6]}@example.com"}, timeout=20)
        assert r.status_code == 404

    def test_demo_account_bypasses_verification(self, s):
        r = s.post(f"{API}/auth/login",
                   json={"email": DEMO_EMAIL, "password": DEMO_PASSWORD}, timeout=20)
        assert r.status_code == 200, r.text
        assert r.json()["token"]
