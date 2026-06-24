"""Backend tests for forgot-password / reset-password flow.

Verifies:
- /api/auth/forgot-password with unknown email returns generic 200 (no leak)
- /api/auth/forgot-password with known email stores a 6-digit code in `password_resets`
- /api/auth/reset-password rejects wrong code (400), short password (400)
- /api/auth/reset-password with valid code returns JWT+user, sets new bcrypt hash
- Login works with new password and after we restore demo1234
"""
import os
import re
import asyncio
import secrets
import requests
import pytest
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv("/app/backend/.env")

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
if not BASE_URL:
    # Fallback to reading frontend/.env
    with open("/app/frontend/.env") as f:
        for line in f:
            if line.startswith("REACT_APP_BACKEND_URL"):
                BASE_URL = line.split("=", 1)[1].strip().rstrip("/")
                break

MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]

DEMO_EMAIL = "demo@agropal.com"
DEMO_PW = "demo1234"


@pytest.fixture(scope="module")
def db():
    client = AsyncIOMotorClient(MONGO_URL)
    return client[DB_NAME]


def _get_reset_code(db_obj, email):
    return asyncio.get_event_loop().run_until_complete(
        db_obj.password_resets.find_one({"email": email})
    )


def _get_user(db_obj, email):
    return asyncio.get_event_loop().run_until_complete(
        db_obj.users.find_one({"email": email})
    )


class TestForgotPassword:
    def test_forgot_password_unknown_email_generic_200(self):
        unknown = f"TEST_unknown_{secrets.token_hex(4)}@example.com"
        r = requests.post(
            f"{BASE_URL}/api/auth/forgot-password",
            json={"email": unknown},
            timeout=20,
        )
        assert r.status_code == 200, r.text
        data = r.json()
        assert "message" in data
        # must not reveal anything
        assert "exist" not in data["message"].lower() or "if an account" in data["message"].lower()

    def test_forgot_password_known_stores_code(self, db):
        r = requests.post(
            f"{BASE_URL}/api/auth/forgot-password",
            json={"email": DEMO_EMAIL},
            timeout=20,
        )
        assert r.status_code == 200, r.text
        rec = _get_reset_code(db, DEMO_EMAIL)
        assert rec is not None, "password_resets row missing"
        assert re.fullmatch(r"\d{6}", rec["code"]), f"code not 6-digit: {rec.get('code')}"
        assert "expires_at" in rec

    def test_reset_password_wrong_code(self):
        r = requests.post(
            f"{BASE_URL}/api/auth/reset-password",
            json={"email": DEMO_EMAIL, "code": "000000", "new_password": "newpassword123"},
            timeout=20,
        )
        assert r.status_code == 400
        assert "Invalid reset code" in r.text

    def test_reset_password_short_password(self, db):
        # ensure we have a valid code first
        requests.post(f"{BASE_URL}/api/auth/forgot-password", json={"email": DEMO_EMAIL}, timeout=20)
        rec = _get_reset_code(db, DEMO_EMAIL)
        r = requests.post(
            f"{BASE_URL}/api/auth/reset-password",
            json={"email": DEMO_EMAIL, "code": rec["code"], "new_password": "short1"},
            timeout=20,
        )
        assert r.status_code == 400
        assert "8 characters" in r.text

    def test_reset_password_success_and_login_with_new_pw(self, db):
        # fresh code
        requests.post(f"{BASE_URL}/api/auth/forgot-password", json={"email": DEMO_EMAIL}, timeout=20)
        rec = _get_reset_code(db, DEMO_EMAIL)
        assert rec is not None
        new_pw = "Newdemo12345"
        r = requests.post(
            f"{BASE_URL}/api/auth/reset-password",
            json={"email": DEMO_EMAIL, "code": rec["code"], "new_password": new_pw},
            timeout=20,
        )
        assert r.status_code == 200, r.text
        data = r.json()
        assert "token" in data and isinstance(data["token"], str) and len(data["token"]) > 20
        assert data["user"]["email"] == DEMO_EMAIL

        # password_resets entry should be single-use (deleted)
        rec2 = _get_reset_code(db, DEMO_EMAIL)
        assert rec2 is None, "password_resets entry should be deleted after single use"

        # bcrypt format check
        user = _get_user(db, DEMO_EMAIL)
        assert user["password_hash"].startswith("$2b$") or user["password_hash"].startswith("$2a$")

        # login with NEW password
        login = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": DEMO_EMAIL, "password": new_pw},
            timeout=20,
        )
        assert login.status_code == 200, login.text
        assert "token" in login.json()

        # old password should fail
        bad = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": DEMO_EMAIL, "password": DEMO_PW},
            timeout=20,
        )
        assert bad.status_code == 401

    def test_zzz_restore_demo_password(self, db):
        """Restore demo password to demo1234 so other tests/UI continue to work."""
        requests.post(f"{BASE_URL}/api/auth/forgot-password", json={"email": DEMO_EMAIL}, timeout=20)
        rec = _get_reset_code(db, DEMO_EMAIL)
        assert rec is not None
        r = requests.post(
            f"{BASE_URL}/api/auth/reset-password",
            json={"email": DEMO_EMAIL, "code": rec["code"], "new_password": DEMO_PW},
            timeout=20,
        )
        assert r.status_code == 200, r.text
        # confirm login with original demo password works again
        login = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": DEMO_EMAIL, "password": DEMO_PW},
            timeout=20,
        )
        assert login.status_code == 200, login.text


class TestAIRegression:
    """Smoke-test AI vision endpoints still work after the changes."""

    @pytest.fixture(scope="class")
    def token(self):
        r = requests.post(
            f"{BASE_URL}/api/auth/login",
            json={"email": DEMO_EMAIL, "password": DEMO_PW},
            timeout=20,
        )
        if r.status_code != 200:
            pytest.skip(f"Login failed: {r.text}")
        return r.json()["token"]

    @pytest.fixture(scope="class")
    def tiny_jpeg_b64(self):
        # 1x1 white JPEG, base64
        return (
            "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAEBAQEBAQEBAQEBAQEBAQEB"
            "AQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEB/9sAQwEBAQEBAQEBAQEB"
            "AQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEB/8AAEQgA"
            "AQABAwEiAAIRAQMRAf/EABUAAQEAAAAAAAAAAAAAAAAAAAAJ/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/E"
            "ABQBAQAAAAAAAAAAAAAAAAAAAAj/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwA/8A//2Q=="
        )

    def test_vision_endpoint(self, token, tiny_jpeg_b64):
        r = requests.post(
            f"{BASE_URL}/api/ai/scan",
            headers={"Authorization": f"Bearer {token}"},
            json={"image_base64": tiny_jpeg_b64, "question": "What plant is this?"},
            timeout=60,
        )
        # Accept either a 200 success or a graceful failure path; main goal: server doesn't 500 due to camera changes
        assert r.status_code in (200, 400), r.text

    def test_crop_lab_endpoint(self, token, tiny_jpeg_b64):
        r = requests.post(
            f"{BASE_URL}/api/ai/crop-lab",
            headers={"Authorization": f"Bearer {token}"},
            json={"image_base64": tiny_jpeg_b64},
            timeout=60,
        )
        assert r.status_code in (200, 400), r.text

    def test_doctor_endpoint(self, token, tiny_jpeg_b64):
        r = requests.post(
            f"{BASE_URL}/api/ai/doctor",
            headers={"Authorization": f"Bearer {token}"},
            json={"image_base64": tiny_jpeg_b64, "symptoms": "leaves yellowing"},
            timeout=60,
        )
        assert r.status_code in (200, 400), r.text
