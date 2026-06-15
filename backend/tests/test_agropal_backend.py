"""AGROPal backend integration tests.

Covers: auth, encyclopedia, stores, weather, garden CRUD, impact, and AI
endpoints (scan, doctor, nutrition, chat). AI tests rely on Emergent LLM key
configured in backend env and may take several seconds each.
"""
import os
import base64
import io
import time
import uuid
import pytest
import requests
from PIL import Image, ImageDraw

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://grow-smarter-garden.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

DEMO_EMAIL = "demo@agropal.com"
DEMO_PASSWORD = "demo1234"


# ------------------------------------------------------------------ helpers
def _real_plant_image_b64() -> str:
    img = Image.new("RGB", (320, 240), (34, 139, 34))
    d = ImageDraw.Draw(img)
    import random
    random.seed(1)
    for _ in range(25):
        x1 = random.randint(0, 280)
        y1 = random.randint(0, 200)
        d.ellipse(
            [x1, y1, x1 + random.randint(20, 60), y1 + random.randint(20, 60)],
            fill=(random.randint(20, 120), random.randint(100, 200), random.randint(20, 80)),
        )
    d.rectangle([0, 200, 320, 240], fill=(101, 67, 33))
    d.line([(160, 240), (160, 120)], fill=(40, 90, 40), width=6)
    buf = io.BytesIO()
    img.save(buf, "JPEG", quality=85)
    return base64.b64encode(buf.getvalue()).decode()


# ------------------------------------------------------------------ fixtures
@pytest.fixture(scope="session")
def s():
    return requests.Session()


@pytest.fixture(scope="session")
def demo_token(s):
    r = s.post(f"{API}/auth/login", json={"email": DEMO_EMAIL, "password": DEMO_PASSWORD}, timeout=20)
    assert r.status_code == 200, f"demo login failed: {r.status_code} {r.text}"
    return r.json()["token"]


@pytest.fixture(scope="session")
def auth_headers(demo_token):
    return {"Authorization": f"Bearer {demo_token}"}


@pytest.fixture(scope="session")
def plant_image_b64():
    return _real_plant_image_b64()


# ------------------------------------------------------------------ auth
class TestAuth:
    def test_register_new_user(self, s):
        email = f"test_user_{uuid.uuid4().hex[:8]}@example.com"
        r = s.post(f"{API}/auth/register", json={"name": "Test User", "email": email, "password": "Passw0rd!"}, timeout=20)
        assert r.status_code == 200, r.text
        body = r.json()
        assert "token" in body and isinstance(body["token"], str) and body["token"]
        assert body["user"]["email"] == email
        assert body["user"]["name"] == "Test User"
        # me works with that token
        me = s.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {body['token']}"}, timeout=20)
        assert me.status_code == 200
        assert me.json()["email"] == email

    def test_register_duplicate(self, s):
        email = f"test_dup_{uuid.uuid4().hex[:6]}@example.com"
        r1 = s.post(f"{API}/auth/register", json={"name": "Dup", "email": email, "password": "Passw0rd!"}, timeout=20)
        assert r1.status_code == 200
        r2 = s.post(f"{API}/auth/register", json={"name": "Dup", "email": email, "password": "Passw0rd!"}, timeout=20)
        assert r2.status_code == 400

    def test_login_demo(self, s):
        r = s.post(f"{API}/auth/login", json={"email": DEMO_EMAIL, "password": DEMO_PASSWORD}, timeout=20)
        assert r.status_code == 200
        body = r.json()
        assert body["user"]["email"] == DEMO_EMAIL
        assert body["token"]

    def test_login_wrong_password(self, s):
        r = s.post(f"{API}/auth/login", json={"email": DEMO_EMAIL, "password": "wrongpw"}, timeout=20)
        assert r.status_code == 401

    def test_me_requires_auth(self, s):
        r = s.get(f"{API}/auth/me", timeout=20)
        assert r.status_code == 401

    def test_me_with_token(self, s, auth_headers):
        r = s.get(f"{API}/auth/me", headers=auth_headers, timeout=20)
        assert r.status_code == 200
        assert r.json()["email"] == DEMO_EMAIL


# ------------------------------------------------------------------ encyclopedia + stores + weather
class TestStatic:
    def test_plants_list(self, s):
        r = s.get(f"{API}/plants", timeout=20)
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert len(data) == 12

    def test_plants_search(self, s):
        r = s.get(f"{API}/plants", params={"search": "tomato"}, timeout=20)
        assert r.status_code == 200
        names = [p["name"] for p in r.json()]
        assert "Tomato" in names

    def test_plants_season_filter(self, s):
        r = s.get(f"{API}/plants", params={"season": "Summer"}, timeout=20)
        assert r.status_code == 200
        seasons = {p["season"] for p in r.json()}
        assert seasons == {"Summer"}

    def test_plant_detail(self, s):
        r = s.get(f"{API}/plants/tomato", timeout=20)
        assert r.status_code == 200
        body = r.json()
        assert body["id"] == "tomato"
        assert body["scientific_name"] == "Solanum lycopersicum"
        assert isinstance(body.get("common_problems", []), list)

    def test_plant_not_found(self, s):
        r = s.get(f"{API}/plants/nope", timeout=20)
        assert r.status_code == 404

    def test_stores(self, s):
        r = s.get(f"{API}/stores", timeout=20)
        assert r.status_code == 200
        assert len(r.json()) == 6

    def test_stores_filter(self, s):
        r = s.get(f"{API}/stores", params={"supply": "Compost"}, timeout=20)
        assert r.status_code == 200
        for store in r.json():
            assert "Compost" in store["supplies"]

    def test_weather(self, s):
        r = s.get(f"{API}/weather", timeout=20)
        assert r.status_code == 200
        b = r.json()
        for k in ("temp_f", "forecast", "watering_tip"):
            assert k in b
        assert isinstance(b["forecast"], list) and len(b["forecast"]) >= 3


# ------------------------------------------------------------------ garden CRUD + impact
class TestGarden:
    def test_garden_requires_auth(self, s):
        r = s.get(f"{API}/garden", timeout=20)
        assert r.status_code == 401

    def test_garden_crud_flow(self, s, auth_headers):
        payload = {"name": "TEST_Tomato", "species": "Solanum", "emoji": "🍅", "health_score": 70}
        r = s.post(f"{API}/garden", json=payload, headers=auth_headers, timeout=20)
        assert r.status_code == 200, r.text
        created = r.json()
        plant_id = created["id"]
        assert created["name"] == "TEST_Tomato"
        assert created["health_score"] == 70

        # list contains it
        rl = s.get(f"{API}/garden", headers=auth_headers, timeout=20)
        assert rl.status_code == 200
        ids = [p["id"] for p in rl.json()]
        assert plant_id in ids

        # update
        ru = s.put(f"{API}/garden/{plant_id}", json={"health_score": 90}, headers=auth_headers, timeout=20)
        assert ru.status_code == 200
        assert ru.json()["health_score"] == 90

        # delete
        rd = s.delete(f"{API}/garden/{plant_id}", headers=auth_headers, timeout=20)
        assert rd.status_code == 200

        # verify gone
        rl2 = s.get(f"{API}/garden", headers=auth_headers, timeout=20)
        ids2 = [p["id"] for p in rl2.json()]
        assert plant_id not in ids2

    def test_impact(self, s, auth_headers):
        r = s.get(f"{API}/impact", headers=auth_headers, timeout=20)
        assert r.status_code == 200
        body = r.json()
        for k in ("plants_tracked", "water_saved_gal", "food_grown_lbs", "monthly_water", "resource_breakdown"):
            assert k in body
        assert isinstance(body["monthly_water"], list) and len(body["monthly_water"]) >= 3
        assert isinstance(body["resource_breakdown"], list)


# ------------------------------------------------------------------ AI endpoints (slow)
class TestAI:
    def test_scan(self, s, auth_headers, plant_image_b64):
        r = s.post(f"{API}/ai/scan", json={"image_base64": plant_image_b64}, headers=auth_headers, timeout=120)
        assert r.status_code == 200, r.text
        data = r.json()
        for k in ("plant_name", "scientific_name", "confidence", "health_status", "issue_detected", "care_summary", "next_steps"):
            assert k in data, f"missing key {k} in {data}"
        assert isinstance(data["next_steps"], list) and len(data["next_steps"]) >= 1
        assert isinstance(data["confidence"], (int, float))

    def test_doctor(self, s, auth_headers):
        r = s.post(
            f"{API}/ai/doctor",
            json={"symptoms": "lower leaves yellowing, soil stays wet", "plant_name": "Tomato"},
            headers=auth_headers,
            timeout=120,
        )
        assert r.status_code == 200, r.text
        data = r.json()
        for k in ("diagnosis", "severity", "likely_causes", "fix_plan", "prevention", "recommended_products"):
            assert k in data, f"missing key {k} in {data}"
        assert isinstance(data["fix_plan"], list) and len(data["fix_plan"]) >= 1

    def test_nutrition(self, s, auth_headers):
        r = s.post(
            f"{API}/ai/nutrition",
            json={"plant_name": "Tomato", "soil_type": "Loam", "goal": "bigger fruit"},
            headers=auth_headers,
            timeout=120,
        )
        assert r.status_code == 200, r.text
        data = r.json()
        for k in ("fertilizer", "npk_ratio", "compost", "soil_amendments", "organic_alternatives", "schedule", "where_to_buy"):
            assert k in data, f"missing key {k} in {data}"

    def test_chat_and_history(self, s, auth_headers):
        sid = f"TEST_{uuid.uuid4().hex[:8]}"
        r = s.post(
            f"{API}/ai/chat",
            json={"message": "How often should I water basil?", "session_id": sid},
            headers=auth_headers,
            timeout=120,
        )
        assert r.status_code == 200, r.text
        body = r.json()
        assert "reply" in body and isinstance(body["reply"], str) and body["reply"].strip()

        rh = s.get(f"{API}/ai/chat/{sid}", headers=auth_headers, timeout=20)
        assert rh.status_code == 200
        history = rh.json()
        assert len(history) >= 2
        roles = [m["role"] for m in history]
        assert "user" in roles and "assistant" in roles
