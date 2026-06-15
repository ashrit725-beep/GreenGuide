"""Backend tests for OpenAI TTS endpoint /api/ai/tts (Dr. Sage voice)."""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://grow-smarter-garden.preview.emergentagent.com").rstrip("/")


@pytest.fixture(scope="module")
def auth_token():
    r = requests.post(
        f"{BASE_URL}/api/auth/login",
        json={"email": "demo@agropal.com", "password": "demo1234"},
        timeout=20,
    )
    assert r.status_code == 200, f"demo login failed: {r.status_code} {r.text}"
    return r.json()["token"]


# --- /api/ai/tts ---
class TestTTS:
    def test_tts_success_returns_audio_base64(self, auth_token):
        r = requests.post(
            f"{BASE_URL}/api/ai/tts",
            json={"text": "Hello, your plant has nitrogen deficiency.", "voice": "sage"},
            headers={"Authorization": f"Bearer {auth_token}"},
            timeout=60,
        )
        assert r.status_code == 200, f"unexpected {r.status_code}: {r.text[:200]}"
        data = r.json()
        assert "audio_base64" in data
        assert isinstance(data["audio_base64"], str)
        assert len(data["audio_base64"]) > 1000, "audio payload looks too small"
        assert data.get("mime") == "audio/mpeg"

    def test_tts_empty_text_returns_400(self, auth_token):
        r = requests.post(
            f"{BASE_URL}/api/ai/tts",
            json={"text": "   ", "voice": "sage"},
            headers={"Authorization": f"Bearer {auth_token}"},
            timeout=15,
        )
        assert r.status_code == 400

    def test_tts_no_auth_returns_401_or_403(self):
        r = requests.post(
            f"{BASE_URL}/api/ai/tts",
            json={"text": "hello", "voice": "sage"},
            timeout=15,
        )
        assert r.status_code in (401, 403)
