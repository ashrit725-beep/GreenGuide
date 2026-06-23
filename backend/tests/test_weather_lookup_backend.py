"""Backend tests for iteration 4 — GreenGuide rename + weather lookup feature.

Covers:
- Root /api/ returns GreenGuide message
- GET /api/weather (default Fresno + source field)
- GET /api/weather/lookup with single-word city (London, Tokyo)
- GET /api/weather/lookup with comma city (Fresno, CA / Austin, TX) — backend retries fallback
- GET /api/weather/lookup empty q -> 400 / no-match -> 404
- Auth still works for demo user post-rename
- POST /api/ai/farm-advisor and POST /api/farm/briefing still return non-empty text
"""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
assert BASE_URL, "REACT_APP_BACKEND_URL must be set"

DEMO_EMAIL = "demo@agropal.com"
DEMO_PASSWORD = "demo1234"


@pytest.fixture(scope="session")
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def auth_token(api):
    r = api.post(f"{BASE_URL}/api/auth/login", json={"email": DEMO_EMAIL, "password": DEMO_PASSWORD}, timeout=30)
    assert r.status_code == 200, f"login failed: {r.status_code} {r.text}"
    return r.json()["token"]


@pytest.fixture(scope="session")
def auth(api, auth_token):
    api.headers.update({"Authorization": f"Bearer {auth_token}"})
    return api


# ---------- Branding / root ----------
class TestBranding:
    def test_root_message_says_greenguide(self, api):
        r = api.get(f"{BASE_URL}/api/", timeout=15)
        assert r.status_code == 200
        msg = r.json().get("message", "")
        assert "GreenGuide" in msg, f"root message lost brand rename: {msg!r}"


# ---------- Weather endpoints (public) ----------
class TestWeatherDefault:
    def test_default_weather_fresno_with_source(self, api):
        r = api.get(f"{BASE_URL}/api/weather", timeout=30)
        assert r.status_code == 200
        data = r.json()
        for key in ("location", "temp_f", "humidity", "wind_mph", "rain_chance",
                    "condition", "forecast", "watering_tip", "source"):
            assert key in data, f"missing field {key} in default weather"
        assert "Fresno" in data["location"]
        assert isinstance(data["forecast"], list) and len(data["forecast"]) == 7
        assert data["source"] in ("live", "fallback")


class TestWeatherLookup:
    def test_lookup_empty_q_returns_400(self, api):
        r = api.get(f"{BASE_URL}/api/weather/lookup", params={"q": "   "}, timeout=15)
        assert r.status_code == 400

    def test_lookup_no_match_returns_404(self, api):
        r = api.get(f"{BASE_URL}/api/weather/lookup", params={"q": "zzqxnonexistentplace999"}, timeout=20)
        assert r.status_code == 404

    @pytest.mark.parametrize("city", ["London", "Tokyo"])
    def test_lookup_single_word_city(self, api, city):
        r = api.get(f"{BASE_URL}/api/weather/lookup", params={"q": city}, timeout=30)
        assert r.status_code == 200, f"{city} -> {r.status_code} {r.text}"
        data = r.json()
        assert "weather" in data and "matched" in data
        assert data["matched"]["name"].lower().startswith(city.lower()[:3])
        wx = data["weather"]
        assert len(wx["forecast"]) == 7
        assert isinstance(wx["temp_f"], (int, float))

    @pytest.mark.parametrize("city", ["Fresno, CA", "Austin, TX"])
    def test_lookup_comma_city_with_fallback(self, api, city):
        r = api.get(f"{BASE_URL}/api/weather/lookup", params={"q": city}, timeout=30)
        assert r.status_code == 200, f"{city} -> {r.status_code} {r.text}"
        data = r.json()
        matched_label = data["matched"]["label"].lower()
        base = city.split(",")[0].strip().lower()
        assert base in matched_label, f"matched {matched_label!r} doesn't contain {base!r}"


# ---------- Auth still works ----------
class TestAuthRegression:
    def test_demo_login_returns_token(self, api):
        r = api.post(f"{BASE_URL}/api/auth/login", json={"email": DEMO_EMAIL, "password": DEMO_PASSWORD}, timeout=20)
        assert r.status_code == 200
        body = r.json()
        assert "token" in body and isinstance(body["token"], str) and len(body["token"]) > 10


# ---------- AI flows ----------
class TestAIRegression:
    def test_farm_advisor_returns_non_empty(self, auth):
        r = auth.post(
            f"{BASE_URL}/api/ai/farm-advisor",
            json={"question": "What should I do today on a 100-acre almond orchard?"},
            timeout=120,
        )
        assert r.status_code == 200, r.text
        body = r.json()
        reply = body.get("reply") or body.get("response") or body.get("message") or ""
        assert isinstance(reply, str) and len(reply.strip()) > 20, f"empty advisor reply: {body}"

    def test_farm_briefing_returns_non_empty(self, auth):
        r = auth.post(f"{BASE_URL}/api/farm/briefing", json={}, timeout=120)
        assert r.status_code == 200, r.text
        body = r.json()
        briefing = body.get("briefing", "")
        assert isinstance(briefing, str) and len(briefing.strip()) > 50, f"short/empty briefing: {body}"
        assert "weather" in body
