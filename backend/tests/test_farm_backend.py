"""AGROPal Farm OS backend tests (iteration 2).

Covers the new farm endpoints:
- GET /api/farm/overview
- GET /api/farm/market
- GET /api/farm/offline-recommendations
- POST /api/farm/satellite-sync
- POST /api/farm/irrigate
- POST /api/ai/farm-advisor
"""
import os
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
    r = s.post(f"{API}/auth/login", json={"email": DEMO_EMAIL, "password": DEMO_PASSWORD}, timeout=20)
    assert r.status_code == 200, f"demo login failed: {r.status_code} {r.text}"
    token = r.json()["token"]
    return {"Authorization": f"Bearer {token}"}


# ------------------------------------------------------------ farm overview
class TestFarmOverview:
    def test_requires_auth(self, s):
        r = s.get(f"{API}/farm/overview", timeout=20)
        assert r.status_code == 401

    def test_overview_payload(self, s, auth_headers):
        r = s.get(f"{API}/farm/overview", headers=auth_headers, timeout=20)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["farm_name"]  # name was renamed to "My Farm" in iteration 3
        assert "kpis" in body and "fields" in body
        kpis = body["kpis"]
        assert "total_acres" in kpis
        for k in ("avg_health", "yield_forecast_tons", "active_alerts"):
            assert k in kpis
        # fields list with required keys
        fields = body["fields"]
        assert isinstance(fields, list) and len(fields) >= 1
        required = {"id", "name", "health", "ndvi", "soil_moisture", "status", "ai_note"}
        for f in fields:
            assert required.issubset(f.keys()), f"field missing keys: {f}"


# ------------------------------------------------------------ irrigate + advisor
class TestIrrigationAndAdvisor:
    def test_irrigate_f2(self, s, auth_headers):
        # Iteration 3 changed FARM_FIELDS to per-user MongoDB; static "f2" is no
        # longer valid. Use a real field id from /api/farm/fields instead.
        flds = s.get(f"{API}/farm/fields", headers=auth_headers, timeout=20).json()
        assert flds, "demo user should have seeded fields"
        target = flds[0]["id"]
        r = s.post(
            f"{API}/farm/irrigate",
            json={"field_id": target, "inches": 0.8},
            headers=auth_headers,
            timeout=20,
        )
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["field_id"] == target
        assert "new_soil_moisture" in body and isinstance(body["new_soil_moisture"], int)
        assert "water_used_gal" in body and isinstance(body["water_used_gal"], int)
        assert body["water_used_gal"] > 0

    def test_irrigate_bad_field(self, s, auth_headers):
        # use a syntactically valid (but non-existent) ObjectId
        r = s.post(
            f"{API}/farm/irrigate",
            json={"field_id": "000000000000000000000000", "inches": 0.5},
            headers=auth_headers,
            timeout=20,
        )
        assert r.status_code == 404

    def test_farm_advisor(self, s, auth_headers):
        r = s.post(
            f"{API}/ai/farm-advisor",
            json={"question": "Best time to irrigate corn this week?"},
            headers=auth_headers,
            timeout=120,
        )
        assert r.status_code == 200, r.text
        body = r.json()
        assert "reply" in body
        assert isinstance(body["reply"], str)
        assert body["reply"].strip()


# ------------------------------------------------------------ satellite + offline
class TestSatelliteOffline:
    def test_satellite_sync(self, s, auth_headers):
        r = s.post(f"{API}/farm/satellite-sync", headers=auth_headers, timeout=20)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["status"] == "synced"
        assert "total_kb" in body and body["total_kb"] > 0
        assert "link" in body and body["link"]
        assert "latency_ms" in body and isinstance(body["latency_ms"], int)
        assert "packets" in body and isinstance(body["packets"], list)
        assert len(body["packets"]) == 5

    def test_offline_recommendations(self, s, auth_headers):
        r = s.get(f"{API}/farm/offline-recommendations", headers=auth_headers, timeout=20)
        assert r.status_code == 200, r.text
        recs = r.json()
        assert isinstance(recs, list)
        assert len(recs) == 4


# ------------------------------------------------------------ market
class TestMarket:
    def test_market(self, s, auth_headers):
        r = s.get(f"{API}/farm/market", headers=auth_headers, timeout=20)
        assert r.status_code == 200, r.text
        crops = r.json()
        assert isinstance(crops, list)
        assert len(crops) == 5
        required = {"price", "change_pct", "demand", "buyer", "trend"}
        for c in crops:
            assert required.issubset(c.keys()), f"crop missing keys: {c}"
            assert isinstance(c["trend"], list) and len(c["trend"]) >= 2
