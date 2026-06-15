"""AGROPal iteration-3 Farm Season Simulator backend tests.

Covers GET /api/farm/sim-crops and POST /api/farm/simulate with multiple
combinations and validates result.weeks, summary, baseline, and comparison.
"""
import os
import itertools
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
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['token']}"}


class TestSimCrops:
    def test_requires_auth(self, s):
        r = s.get(f"{API}/farm/sim-crops", timeout=20)
        assert r.status_code == 401

    def test_returns_five_crops(self, s, auth_headers):
        r = s.get(f"{API}/farm/sim-crops", headers=auth_headers, timeout=20)
        assert r.status_code == 200, r.text
        crops = r.json()
        assert isinstance(crops, list)
        assert len(crops) == 5
        names = {c["key"] for c in crops}
        assert names == {"Corn", "Wheat", "Soybeans", "Tomatoes", "Rice"}
        for c in crops:
            assert "emoji" in c


class TestSimulate:
    def test_simulate_default_payload(self, s, auth_headers):
        body = {
            "crop": "Corn",
            "irrigation": "ai_smart",
            "fertilizer": "regenerative",
            "climate": "temperate",
            "acres": 120,
        }
        r = s.post(f"{API}/farm/simulate", json=body, headers=auth_headers, timeout=30)
        assert r.status_code == 200, r.text
        data = r.json()
        # top-level fields
        for k in ("crop", "emoji", "acres", "result", "baseline", "comparison"):
            assert k in data, f"missing {k}"
        assert data["crop"] == "Corn"
        assert data["acres"] == 120

        # weeks: 14 entries with required fields
        weeks = data["result"]["weeks"]
        assert isinstance(weeks, list) and len(weeks) == 14
        required = {"week", "rainfall", "irrigation", "moisture", "health", "soil_health"}
        for w in weeks:
            assert required.issubset(w.keys()), f"week missing keys: {w}"

        # summary
        for k in ("yield_tons", "water_used_gal", "profit", "sustainability"):
            assert k in data["result"], f"summary missing {k}"
            assert isinstance(data["result"][k], (int, float))

        # baseline shape
        for k in ("yield_tons", "water_used_gal", "profit", "sustainability"):
            assert k in data["baseline"]

        # comparison sanity
        comp = data["comparison"]
        for k in ("water_saved_pct", "yield_change_pct", "profit_change_pct", "sustainability_gain"):
            assert k in comp
        assert 0 <= comp["water_saved_pct"] <= 100, f"water_saved_pct out of range: {comp['water_saved_pct']}"

    @pytest.mark.parametrize(
        "crop,irrigation,fertilizer,climate",
        [
            ("Wheat", "low", "balanced", "arid"),
            ("Soybeans", "high", "chemical", "tropical"),
            ("Tomatoes", "ai_smart", "regenerative", "temperate"),
            ("Rice", "high", "balanced", "tropical"),
            ("Corn", "low", "chemical", "arid"),
        ],
    )
    def test_simulate_combos(self, s, auth_headers, crop, irrigation, fertilizer, climate):
        body = {
            "crop": crop, "irrigation": irrigation, "fertilizer": fertilizer,
            "climate": climate, "acres": 200,
        }
        r = s.post(f"{API}/farm/simulate", json=body, headers=auth_headers, timeout=30)
        assert r.status_code == 200, f"{body} -> {r.status_code} {r.text}"
        data = r.json()
        assert len(data["result"]["weeks"]) == 14
        wsp = data["comparison"]["water_saved_pct"]
        assert 0 <= wsp <= 100, f"water_saved_pct out of range for {body}: {wsp}"

    def test_simulate_unknown_crop(self, s, auth_headers):
        r = s.post(f"{API}/farm/simulate",
                   json={"crop": "Banana", "irrigation": "ai_smart",
                         "fertilizer": "regenerative", "climate": "temperate", "acres": 50},
                   headers=auth_headers, timeout=20)
        assert r.status_code == 400

    def test_simulate_requires_auth(self, s):
        r = s.post(f"{API}/farm/simulate", json={"crop": "Corn"}, timeout=20)
        assert r.status_code == 401
