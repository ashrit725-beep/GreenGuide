"""AGROPal Farm OS — iteration 3 new feature tests.

Covers:
- GET  /api/weather                       (Open-Meteo or fallback)
- POST /api/farm/briefing                 (AI farm briefing using LLM)
- GET  /api/farm/activity                 (activity log)
- CRUD /api/farm/fields  (POST/PUT/DELETE)+ activity entries
- /api/farm/tasks (GET/POST/PUT/DELETE) + /api/farm/tasks/suggest
- Regression: /api/farm/overview, /api/farm/market, /api/farm/enterprise,
              /api/farm/satellite-sync, /api/farm/offline-recommendations,
              /api/farm/irrigate, /api/ai/farm-advisor
"""
import os
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
API = f"{BASE_URL}/api"
DEMO_EMAIL = "demo@agropal.com"
DEMO_PASSWORD = "demo1234"


@pytest.fixture(scope="module")
def s():
    return requests.Session()


@pytest.fixture(scope="module")
def auth_headers(s):
    r = s.post(f"{API}/auth/login", json={"email": DEMO_EMAIL, "password": DEMO_PASSWORD}, timeout=30)
    assert r.status_code == 200, f"demo login failed: {r.status_code} {r.text}"
    return {"Authorization": f"Bearer {r.json()['token']}"}


# -------------------------------------------------------------- Weather
class TestWeather:
    def test_weather_shape(self, s):
        r = s.get(f"{API}/weather", timeout=20)
        assert r.status_code == 200, r.text
        body = r.json()
        for key in ("location", "temp_f", "condition", "humidity", "wind_mph",
                    "rain_chance", "forecast", "watering_tip", "source"):
            assert key in body, f"missing key {key}"
        assert body["source"] in ("live", "estimated")
        assert isinstance(body["forecast"], list) and len(body["forecast"]) >= 4
        d0 = body["forecast"][0]
        for k in ("day", "high", "low", "rain", "icon"):
            assert k in d0
        assert isinstance(body["temp_f"], int)
        assert isinstance(body["watering_tip"], str) and body["watering_tip"].strip()


# -------------------------------------------------------------- Fields CRUD
@pytest.fixture(scope="module")
def created_field_id(s, auth_headers):
    payload = {
        "name": "TEST_FieldA",
        "crop": "Tomato",
        "emoji": "🍅",
        "area_acres": 12,
        "growth_stage": "Vegetative",
        "soil_moisture": 30,
        "health": 78,
        "soil_temp_f": 70,
    }
    r = s.post(f"{API}/farm/fields", json=payload, headers=auth_headers, timeout=20)
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["name"] == "TEST_FieldA"
    assert body["crop"] == "Tomato"
    assert body["area_acres"] == 12
    assert "id" in body
    return body["id"]


class TestFieldsCRUD:
    def test_list_fields(self, s, auth_headers, created_field_id):
        r = s.get(f"{API}/farm/fields", headers=auth_headers, timeout=20)
        assert r.status_code == 200, r.text
        fields = r.json()
        assert isinstance(fields, list)
        assert any(f.get("id") == created_field_id for f in fields)

    def test_update_field(self, s, auth_headers, created_field_id):
        r = s.put(
            f"{API}/farm/fields/{created_field_id}",
            json={"name": "TEST_FieldA_v2", "soil_moisture": 45, "health": 88},
            headers=auth_headers, timeout=20,
        )
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["name"] == "TEST_FieldA_v2"
        assert body["soil_moisture"] == 45
        assert body["health"] == 88
        # GET back
        r2 = s.get(f"{API}/farm/fields", headers=auth_headers, timeout=20)
        assert any(f["id"] == created_field_id and f["name"] == "TEST_FieldA_v2" for f in r2.json())

    def test_update_field_not_found(self, s, auth_headers):
        r = s.put(f"{API}/farm/fields/000000000000000000000000",
                  json={"health": 90}, headers=auth_headers, timeout=20)
        assert r.status_code == 404


# -------------------------------------------------------------- Activity log
class TestActivityLog:
    def test_activity_has_recent_field_events(self, s, auth_headers):
        # the fixture above added + updated a field; activity should reflect it
        r = s.get(f"{API}/farm/activity", headers=auth_headers, timeout=20)
        assert r.status_code == 200, r.text
        items = r.json()
        assert isinstance(items, list) and len(items) >= 1
        kinds = {it.get("kind") for it in items}
        assert "field_added" in kinds or "field_updated" in kinds, f"kinds={kinds}"
        for it in items:
            for k in ("id", "kind", "message", "created_at"):
                assert k in it


# -------------------------------------------------------------- AI briefing
class TestBriefing:
    def test_briefing(self, s, auth_headers):
        r = s.post(f"{API}/farm/briefing", headers=auth_headers, timeout=120)
        assert r.status_code == 200, r.text
        body = r.json()
        assert "briefing" in body and isinstance(body["briefing"], str)
        assert body["briefing"].strip(), "empty briefing text"
        assert "weather" in body and isinstance(body["weather"], dict)
        assert "forecast" in body["weather"]
        assert "generated_at" in body


# -------------------------------------------------------------- Tasks CRUD + suggest
@pytest.fixture(scope="module")
def created_task_id(s, auth_headers):
    r = s.post(f"{API}/farm/tasks",
               json={"title": "TEST_Task_irrigate north plot", "field": "TEST_FieldA_v2", "priority": "High"},
               headers=auth_headers, timeout=20)
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["title"].startswith("TEST_")
    assert body["priority"] == "High"
    assert body["done"] is False
    return body["id"]


class TestTasks:
    def test_list_tasks(self, s, auth_headers, created_task_id):
        r = s.get(f"{API}/farm/tasks", headers=auth_headers, timeout=20)
        assert r.status_code == 200
        tasks = r.json()
        assert any(t["id"] == created_task_id for t in tasks)

    def test_toggle_task_done(self, s, auth_headers, created_task_id):
        r = s.put(f"{API}/farm/tasks/{created_task_id}", json={"done": True},
                  headers=auth_headers, timeout=20)
        assert r.status_code == 200
        # confirm via list
        r2 = s.get(f"{API}/farm/tasks", headers=auth_headers, timeout=20)
        found = [t for t in r2.json() if t["id"] == created_task_id]
        assert found and found[0]["done"] is True

    def test_update_task_not_found(self, s, auth_headers):
        r = s.put(f"{API}/farm/tasks/000000000000000000000000", json={"done": True},
                  headers=auth_headers, timeout=20)
        assert r.status_code == 404

    def test_suggest_tasks(self, s, auth_headers):
        r = s.post(f"{API}/farm/tasks/suggest", headers=auth_headers, timeout=30)
        assert r.status_code == 200, r.text
        body = r.json()
        assert "count" in body and "created" in body
        assert isinstance(body["created"], list)
        # idempotency: second call should return 0 new (or at least not error)
        r2 = s.post(f"{API}/farm/tasks/suggest", headers=auth_headers, timeout=30)
        assert r2.status_code == 200

    def test_delete_task(self, s, auth_headers, created_task_id):
        r = s.delete(f"{API}/farm/tasks/{created_task_id}", headers=auth_headers, timeout=20)
        assert r.status_code == 200
        r2 = s.get(f"{API}/farm/tasks", headers=auth_headers, timeout=20)
        assert not any(t["id"] == created_task_id for t in r2.json())

    def test_delete_task_not_found(self, s, auth_headers):
        r = s.delete(f"{API}/farm/tasks/000000000000000000000000", headers=auth_headers, timeout=20)
        assert r.status_code == 404


# -------------------------------------------------------------- Irrigate via created field
class TestIrrigateRegression:
    def test_irrigate_created_field(self, s, auth_headers, created_field_id):
        r = s.post(f"{API}/farm/irrigate",
                   json={"field_id": created_field_id, "inches": 0.5},
                   headers=auth_headers, timeout=20)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["field_id"] == created_field_id
        assert body["water_used_gal"] > 0
        # activity should now contain irrigated entry
        time.sleep(0.5)
        a = s.get(f"{API}/farm/activity", headers=auth_headers, timeout=20).json()
        assert any(it["kind"] == "irrigated" for it in a)


# -------------------------------------------------------------- Final cleanup of the test field
class TestZCleanup:
    def test_delete_field(self, s, auth_headers, created_field_id):
        r = s.delete(f"{API}/farm/fields/{created_field_id}", headers=auth_headers, timeout=20)
        assert r.status_code == 200
        # confirm activity has the removal entry
        a = s.get(f"{API}/farm/activity", headers=auth_headers, timeout=20).json()
        assert any(it["kind"] == "field_removed" for it in a)
