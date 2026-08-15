from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import json
import re
import ssl
import base64
import asyncio
import random
import smtplib
import logging
import secrets
from email.message import EmailMessage
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Annotated, Any

import httpx
import bcrypt
import jwt
from bson import ObjectId
from fastapi import FastAPI, APIRouter, HTTPException, Request, Depends
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, ConfigDict, BeforeValidator, EmailStr

from anthropic import AsyncAnthropic
from openai import AsyncOpenAI

from seed_data import PLANTS, STORES, FARM_FIELDS, MARKET, OFFLINE_RECOMMENDATIONS, SATELLITE_PACKETS, SIM_CROPS, ENTERPRISE

# ---------------------------------------------------------------------------
# Setup
# ---------------------------------------------------------------------------
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALGORITHM = "HS256"
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')
AI_PROVIDER = os.environ.get('DEFAULT_AI_PROVIDER', 'gemini')
AI_MODEL = os.environ.get('DEFAULT_AI_MODEL', 'gemini-3.1-pro-preview')

# Direct provider integrations (user-supplied keys)
ANTHROPIC_API_KEY = os.environ.get('ANTHROPIC_API_KEY')
OPENAI_API_KEY = os.environ.get('OPENAI_API_KEY')
KIMI_API_KEY = os.environ.get('KIMI_API_KEY')
KIMI_BASE_URL = os.environ.get('KIMI_BASE_URL', 'https://api.moonshot.ai/v1')
ANTHROPIC_MODEL = os.environ.get('ANTHROPIC_MODEL', 'claude-sonnet-5')
KIMI_MODEL = os.environ.get('KIMI_MODEL', 'kimi-k3')
OPENAI_TTS_MODEL = os.environ.get('OPENAI_TTS_MODEL', 'gpt-4o-mini-tts')

anthropic_client = AsyncAnthropic(api_key=ANTHROPIC_API_KEY) if ANTHROPIC_API_KEY else None
openai_client = AsyncOpenAI(api_key=OPENAI_API_KEY) if OPENAI_API_KEY else None
kimi_client = AsyncOpenAI(api_key=KIMI_API_KEY, base_url=KIMI_BASE_URL) if KIMI_API_KEY else None

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger("agropal")

app = FastAPI(title="GreenGuide API")
api_router = APIRouter(prefix="/api")

# ---------------------------------------------------------------------------
# Mongo helpers
# ---------------------------------------------------------------------------
PyObjectId = Annotated[str, BeforeValidator(lambda v: str(v) if isinstance(v, ObjectId) else v)]


class BaseDocument(BaseModel):
    model_config = ConfigDict(populate_by_name=True, arbitrary_types_allowed=True)
    id: Optional[PyObjectId] = Field(default=None, alias="_id")

    @classmethod
    def from_mongo(cls, doc: dict):
        if not doc:
            return None
        return cls(**doc)

    def to_mongo(self) -> dict:
        data = self.model_dump(by_alias=True, exclude_none=True)
        data.pop("_id", None)
        return data


# ---------------------------------------------------------------------------
# Auth utilities
# ---------------------------------------------------------------------------
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
        "type": "access",
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user["id"] = str(user.pop("_id"))
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


# ---------------------------------------------------------------------------
# Email (Gmail SMTP) + verification codes
# ---------------------------------------------------------------------------
SMTP_HOST = os.environ.get("SMTP_HOST", "smtp.gmail.com")
SMTP_PORT = int(os.environ.get("SMTP_PORT", "465"))
SMTP_USER = os.environ.get("SMTP_USER")
SMTP_PASSWORD = os.environ.get("SMTP_PASSWORD")
SMTP_FROM = os.environ.get("SMTP_FROM", SMTP_USER)


def _verification_email_html(name: str, code: str) -> str:
    return f"""
    <div style="background:#F9F8F6;padding:32px;font-family:Arial,Helvetica,sans-serif;color:#2C332A">
      <div style="max-width:480px;margin:auto;background:#fff;border:1px solid #E4E2DC;border-radius:20px;overflow:hidden">
        <div style="background:#4A6741;padding:28px 32px;color:#fff">
          <div style="font-size:24px;font-weight:700">🌱 GreenGuide</div>
          <div style="opacity:.85;font-size:13px;margin-top:4px">Your AI garden &amp; farm copilot</div>
        </div>
        <div style="padding:32px">
          <p style="font-size:16px">Hi {name},</p>
          <p style="color:#5C6658;font-size:15px;line-height:1.6">
            Welcome to GreenGuide! Use the verification code below to confirm your email and start growing smarter.
          </p>
          <div style="margin:28px 0;text-align:center">
            <div style="display:inline-block;background:#F0EFEB;border:1px dashed #C49A6C;border-radius:14px;
              padding:18px 30px;font-size:34px;letter-spacing:10px;font-weight:700;color:#3D5635">{code}</div>
          </div>
          <p style="color:#5C6658;font-size:13px">This code expires in 15 minutes. If you didn't request it, you can ignore this email.</p>
          <p style="color:#9BA383;font-size:12px;margin-top:24px">Grow more with less — water, waste &amp; cost. 🌿</p>
        </div>
      </div>
    </div>
    """


def _send_email_sync(to: str, subject: str, html: str):
    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = f"GreenGuide <{SMTP_FROM}>"
    msg["To"] = to
    msg.set_content("Your GreenGuide verification code is included in this email (HTML view required).")
    msg.add_alternative(html, subtype="html")
    ctx = ssl.create_default_context()
    with smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT, context=ctx, timeout=20) as server:
        server.login(SMTP_USER, SMTP_PASSWORD)
        server.send_message(msg)


async def send_email(to: str, subject: str, html: str) -> bool:
    if not SMTP_USER or not SMTP_PASSWORD:
        logger.warning("SMTP not configured; skipping email to %s", to)
        return False
    try:
        await asyncio.to_thread(_send_email_sync, to, subject, html)
        logger.info("Verification email sent to %s", to)
        return True
    except Exception as e:  # noqa: BLE001
        logger.exception("Email send failed: %s", e)
        return False


def _gen_code() -> str:
    return f"{secrets.randbelow(900000) + 100000}"


async def create_and_send_code(email: str, name: str = "there") -> bool:
    code = _gen_code()
    await db.email_verifications.update_one(
        {"email": email},
        {"$set": {
            "email": email,
            "code": code,
            "expires_at": datetime.now(timezone.utc) + timedelta(minutes=15),
            "created_at": datetime.now(timezone.utc),
        }},
        upsert=True,
    )
    return await send_email(email, "Your GreenGuide verification code", _verification_email_html(name, code))


def _reset_email_html(name: str, code: str) -> str:
    return f"""
    <div style="background:#F9F8F6;padding:32px;font-family:Arial,Helvetica,sans-serif;color:#2C332A">
      <div style="max-width:480px;margin:auto;background:#fff;border:1px solid #E4E2DC;border-radius:20px;overflow:hidden">
        <div style="background:#4A6741;padding:28px 32px;color:#fff">
          <div style="font-size:24px;font-weight:700">🌱 GreenGuide</div>
          <div style="opacity:.85;font-size:13px;margin-top:4px">Password reset</div>
        </div>
        <div style="padding:32px">
          <p style="font-size:16px">Hi {name},</p>
          <p style="color:#5C6658;font-size:15px;line-height:1.6">
            We received a request to reset your GreenGuide password. Use the code below to set a new one.
          </p>
          <div style="margin:28px 0;text-align:center">
            <div style="display:inline-block;background:#F0EFEB;border:1px dashed #C49A6C;border-radius:14px;
              padding:18px 30px;font-size:34px;letter-spacing:10px;font-weight:700;color:#3D5635">{code}</div>
          </div>
          <p style="color:#5C6658;font-size:13px">This code expires in 15 minutes. If you didn't request a reset, you can safely ignore this email — your password won't change.</p>
          <p style="color:#9BA383;font-size:12px;margin-top:24px">Grow more with less — water, waste &amp; cost. 🌿</p>
        </div>
      </div>
    </div>
    """


async def create_and_send_reset_code(email: str, name: str = "there") -> bool:
    code = _gen_code()
    await db.password_resets.update_one(
        {"email": email},
        {"$set": {
            "email": email,
            "code": code,
            "expires_at": datetime.now(timezone.utc) + timedelta(minutes=15),
            "created_at": datetime.now(timezone.utc),
        }},
        upsert=True,
    )
    return await send_email(email, "Reset your GreenGuide password", _reset_email_html(name, code))


# ---------------------------------------------------------------------------
# Farm Simulator engine
# ---------------------------------------------------------------------------
def run_season(crop_key: str, irrigation: str, fertilizer: str, climate: str, acres: int, seed: int) -> dict:
    crop = SIM_CROPS.get(crop_key) or SIM_CROPS["Corn"]
    rnd = random.Random(seed)
    rain_base = {"arid": 6, "temperate": 16, "tropical": 30}.get(climate, 16)
    opt_lo, opt_hi = crop["opt_moist"]

    moisture = 35.0
    soil_health = {"chemical": 55, "balanced": 62, "regenerative": 68}.get(fertilizer, 62)
    health = 80.0
    total_irrig_mm = 0.0
    total_fert = 0.0
    weeks = []

    for w in range(1, 15):
        temp = 20 + rnd.uniform(-3, 7) + (8 if climate == "tropical" else 0) - (3 if climate == "arid" else 0)
        roll = rnd.random()
        rainfall = max(0.0, rnd.gauss(rain_base, rain_base * 0.5))
        if roll > 0.9:
            rainfall += rain_base * 2.0          # storm week
        elif roll < 0.1:
            rainfall = 0.0                        # drought week
        et = crop["water_need"] * 25.4 * (0.55 + (temp - 20) / 80)  # mm/week evapotranspiration

        if irrigation == "high":
            irr = 30.0
        elif irrigation == "low":
            irr = 8.0
        else:  # ai_smart — maintain the optimal band, never over-water
            target = (opt_lo + opt_hi) / 2
            projected = moisture + (rainfall - et) * 0.9
            irr = max(0.0, min(32.0, (target - projected) / 0.9)) if projected < opt_lo else 0.0

        total_irrig_mm += irr
        moisture += (rainfall + irr - et) * 0.9
        moisture = max(5.0, min(60.0, moisture))

        total_fert += {"chemical": 4.0, "balanced": 2.5, "regenerative": 1.5}.get(fertilizer, 2.5)
        soil_health += {"chemical": -0.6, "balanced": 0.1, "regenerative": 0.9}.get(fertilizer, 0.1)
        soil_health = max(20.0, min(95.0, soil_health))

        if opt_lo <= moisture <= opt_hi:
            health += 1.5
        else:
            d = min(abs(moisture - opt_lo), abs(moisture - opt_hi))
            health -= d * 0.28
        health += {"chemical": 0.8, "balanced": 0.5, "regenerative": 0.3}.get(fertilizer, 0.5)
        health = max(20.0, min(100.0, health))

        weeks.append({
            "week": w, "rainfall": round(rainfall), "irrigation": round(irr),
            "moisture": round(moisture), "health": round(health),
            "soil_health": round(soil_health), "temp": round(temp),
        })

    avg_health = sum(x["health"] for x in weeks) / len(weeks)
    yield_per_acre = crop["base_yield"] * (avg_health / 100) * (0.75 + 0.5 * soil_health / 100)
    total_yield = yield_per_acre * acres
    water_gal = total_irrig_mm * acres * 1069.0
    revenue = total_yield * crop["price"]
    water_cost = water_gal * 0.0018
    fert_cost = total_fert * acres * {"chemical": 1.1, "balanced": 1.3, "regenerative": 1.5}.get(fertilizer, 1.3)
    profit = revenue - water_cost - fert_cost

    fert_score = {"chemical": 35, "balanced": 65, "regenerative": 92}.get(fertilizer, 65)
    water_eff = max(0, 100 - (total_irrig_mm / 3.2))
    sustainability = round(0.4 * soil_health + 0.3 * water_eff + 0.3 * fert_score)

    return {
        "weeks": weeks,
        "final_health": round(avg_health),
        "final_soil_health": round(soil_health),
        "yield_tons": round(total_yield),
        "yield_per_acre": round(yield_per_acre, 1),
        "water_used_gal": round(water_gal),
        "irrigation_mm": round(total_irrig_mm),
        "revenue": round(revenue),
        "profit": round(profit),
        "sustainability": max(0, min(100, sustainability)),
    }


# ---------------------------------------------------------------------------
# Pydantic models
# ---------------------------------------------------------------------------
class RegisterInput(BaseModel):
    name: str
    email: EmailStr
    password: str


class LoginInput(BaseModel):
    email: EmailStr
    password: str


class VerifyInput(BaseModel):
    email: EmailStr
    code: str


class ResendInput(BaseModel):
    email: EmailStr


class ForgotPasswordInput(BaseModel):
    email: EmailStr


class ResetPasswordInput(BaseModel):
    email: EmailStr
    code: str
    new_password: str


class GardenPlantInput(BaseModel):
    name: str
    species: Optional[str] = ""
    emoji: Optional[str] = "🌱"
    growth_stage: Optional[str] = "Seedling"
    health_score: Optional[int] = 80
    watering_schedule: Optional[str] = "Every 3 days"
    notes: Optional[str] = ""
    image: Optional[str] = None
    next_water: Optional[str] = None


class GardenPlantUpdate(BaseModel):
    name: Optional[str] = None
    species: Optional[str] = None
    emoji: Optional[str] = None
    growth_stage: Optional[str] = None
    health_score: Optional[int] = None
    watering_schedule: Optional[str] = None
    notes: Optional[str] = None
    next_water: Optional[str] = None


class ScanInput(BaseModel):
    image_base64: str


class CropLabInput(BaseModel):
    image_base64: str


class DoctorInput(BaseModel):
    symptoms: str = ""
    plant_name: str = ""
    image_base64: Optional[str] = None


class NutritionInput(BaseModel):
    plant_name: str
    soil_type: Optional[str] = ""
    goal: Optional[str] = "healthy growth"


class ChatInput(BaseModel):
    message: str
    session_id: str
    plant_context: Optional[str] = ""


# ---------------------------------------------------------------------------
# AI helpers
# ---------------------------------------------------------------------------
def _extract_json(text: str) -> Any:
    """Pull the first JSON object out of an LLM response."""
    fenced = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", text, re.DOTALL)
    candidate = fenced.group(1) if fenced else None
    if candidate is None:
        brace = re.search(r"\{.*\}", text, re.DOTALL)
        candidate = brace.group(0) if brace else None
    if candidate is None:
        return None
    try:
        return json.loads(candidate)
    except json.JSONDecodeError:
        return None


async def call_ai_json(system_message: str, prompt: str, image_base64: Optional[str] = None) -> dict:
    """Vision + structured JSON via Anthropic Claude."""
    if not anthropic_client:
        raise HTTPException(status_code=503, detail="AI service not configured")
    content = []
    if image_base64:
        media_type = "image/jpeg"
        if image_base64.startswith("data:"):
            try:
                media_type = image_base64[5:image_base64.index(";")]
            except ValueError:
                media_type = "image/jpeg"
            clean = image_base64.split(",", 1)[1]
        else:
            clean = image_base64
        content.append({
            "type": "image",
            "source": {"type": "base64", "media_type": media_type, "data": clean},
        })
    content.append({"type": "text", "text": prompt})
    try:
        msg = await anthropic_client.messages.create(
            model=ANTHROPIC_MODEL,
            max_tokens=3000,
            system=system_message + "\n\nRespond with ONLY valid JSON — no markdown fences, no prose.",
            messages=[{"role": "user", "content": content}],
        )
        response = "".join(b.text for b in msg.content if getattr(b, "type", None) == "text")
    except Exception as e:  # noqa: BLE001
        logger.exception("Anthropic call failed")
        raise HTTPException(status_code=502, detail=f"AI request failed: {e}")

    data = _extract_json(response)
    if data is None:
        raise HTTPException(status_code=502, detail="AI returned an unparseable response")
    return data


async def call_ai_text(system_message: str, prompt: str, session_id: str) -> str:
    """Conversational text via Kimi (Moonshot, OpenAI-compatible)."""
    if not kimi_client:
        raise HTTPException(status_code=503, detail="AI service not configured")
    try:
        resp = await kimi_client.chat.completions.create(
            model=KIMI_MODEL,
            messages=[
                {"role": "system", "content": system_message},
                {"role": "user", "content": prompt},
            ],
        )
        return resp.choices[0].message.content or ""
    except Exception as e:  # noqa: BLE001
        logger.exception("Kimi chat failed")
        raise HTTPException(status_code=502, detail=f"AI request failed: {e}")


# ---------------------------------------------------------------------------
# Auth routes
# ---------------------------------------------------------------------------
@api_router.post("/auth/register")
async def register(payload: RegisterInput):
    email = payload.email.lower()
    existing = await db.users.find_one({"email": email})
    if existing and existing.get("verified"):
        raise HTTPException(status_code=400, detail="Email already registered. Please sign in.")
    if existing:
        await db.users.update_one(
            {"email": email},
            {"$set": {"name": payload.name, "password_hash": hash_password(payload.password)}},
        )
    else:
        await db.users.insert_one({
            "name": payload.name,
            "email": email,
            "password_hash": hash_password(payload.password),
            "role": "user",
            "verified": False,
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
    sent = await create_and_send_code(email, payload.name)
    return {
        "requires_verification": True,
        "email": email,
        "email_sent": sent,
        "message": "We've sent a 6-digit verification code to your email.",
    }


@api_router.post("/auth/verify-email")
async def verify_email(payload: VerifyInput):
    email = payload.email.lower()
    rec = await db.email_verifications.find_one({"email": email})
    if not rec or rec.get("code") != payload.code.strip():
        raise HTTPException(status_code=400, detail="Invalid verification code.")
    expires = rec["expires_at"]
    if expires.tzinfo is None:
        expires = expires.replace(tzinfo=timezone.utc)
    if expires < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Code expired. Please request a new one.")
    user = await db.users.find_one({"email": email})
    if not user:
        raise HTTPException(status_code=404, detail="Account not found.")
    await db.users.update_one({"email": email}, {"$set": {"verified": True}})
    await db.email_verifications.delete_one({"email": email})
    uid = str(user["_id"])
    token = create_access_token(uid, email)
    return {"token": token, "user": {"id": uid, "name": user.get("name"), "email": email, "role": user.get("role", "user")}}


@api_router.post("/auth/resend-code")
async def resend_code(payload: ResendInput):
    email = payload.email.lower()
    user = await db.users.find_one({"email": email})
    if not user:
        raise HTTPException(status_code=404, detail="No account found for that email.")
    if user.get("verified"):
        raise HTTPException(status_code=400, detail="Email is already verified. Please sign in.")
    sent = await create_and_send_code(email, user.get("name", "there"))
    return {"message": "A new verification code is on its way.", "email_sent": sent}


@api_router.post("/auth/forgot-password")
async def forgot_password(payload: ForgotPasswordInput):
    email = payload.email.lower()
    user = await db.users.find_one({"email": email})
    # Always return a generic response so we never reveal whether an email exists.
    if user:
        await create_and_send_reset_code(email, user.get("name", "there"))
    return {"message": "If an account exists for that email, we've sent a password reset code."}


@api_router.post("/auth/reset-password")
async def reset_password(payload: ResetPasswordInput):
    email = payload.email.lower()
    if len(payload.new_password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters.")
    rec = await db.password_resets.find_one({"email": email})
    if not rec or rec.get("code") != payload.code.strip():
        raise HTTPException(status_code=400, detail="Invalid reset code.")
    expires = rec["expires_at"]
    if expires.tzinfo is None:
        expires = expires.replace(tzinfo=timezone.utc)
    if expires < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Reset code expired. Please request a new one.")
    user = await db.users.find_one({"email": email})
    if not user:
        raise HTTPException(status_code=404, detail="Account not found.")
    await db.users.update_one(
        {"email": email},
        {"$set": {"password_hash": hash_password(payload.new_password), "verified": True}},
    )
    await db.password_resets.delete_one({"email": email})  # single-use
    uid = str(user["_id"])
    token = create_access_token(uid, email)
    return {"token": token, "user": {"id": uid, "name": user.get("name"), "email": email, "role": user.get("role", "user")}}


@api_router.post("/auth/login")
async def login(payload: LoginInput):
    email = payload.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if not user.get("verified", False):
        await create_and_send_code(email, user.get("name", "there"))
        raise HTTPException(status_code=403, detail={
            "requires_verification": True,
            "email": email,
            "message": "Please verify your email. We've sent you a fresh code.",
        })
    uid = str(user["_id"])
    token = create_access_token(uid, email)
    return {
        "token": token,
        "user": {"id": uid, "name": user.get("name"), "email": email, "role": user.get("role", "user")},
    }


@api_router.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return {"id": user["id"], "name": user.get("name"), "email": user.get("email"), "role": user.get("role", "user")}


# ---------------------------------------------------------------------------
# Encyclopedia + stores
# ---------------------------------------------------------------------------
@api_router.get("/plants")
async def list_plants(search: str = "", season: str = "All", category: str = "All"):
    results = PLANTS
    if search:
        s = search.lower()
        results = [p for p in results if s in p["name"].lower() or s in p["scientific_name"].lower() or s in p["category"].lower()]
    if season and season != "All":
        results = [p for p in results if p["season"] == season]
    if category and category != "All":
        results = [p for p in results if p["category"] == category]
    return results


@api_router.get("/plants/{plant_id}")
async def get_plant(plant_id: str):
    plant = next((p for p in PLANTS if p["id"] == plant_id), None)
    if not plant:
        raise HTTPException(status_code=404, detail="Plant not found")
    return plant


@api_router.get("/stores")
async def list_stores(supply: str = "All"):
    if supply and supply != "All":
        return [s for s in STORES if supply in s["supplies"]]
    return STORES


_WEATHER_FALLBACK = {
    "location": "Fresno, CA",
    "temp_f": 78,
    "condition": "Partly Cloudy",
    "humidity": 54,
    "wind_mph": 8,
    "rain_chance": 15,
    "forecast": [
        {"day": "Mon", "high": 80, "low": 61, "rain": 10, "icon": "sun"},
        {"day": "Tue", "high": 77, "low": 60, "rain": 40, "icon": "cloud-rain"},
        {"day": "Wed", "high": 74, "low": 58, "rain": 70, "icon": "cloud-rain"},
        {"day": "Thu", "high": 79, "low": 60, "rain": 20, "icon": "cloud"},
        {"day": "Fri", "high": 82, "low": 63, "rain": 5, "icon": "sun"},
    ],
    "watering_tip": "Rain is likely midweek — hold off on watering the evening before to avoid overwatering and save water.",
    "source": "estimated",
}

_WEATHER_CACHE: dict = {}


def _wmo_icon(code: int) -> str:
    if code in (0, 1):
        return "sun"
    if code in (2, 3, 45, 48):
        return "cloud"
    return "cloud-rain"


def _wmo_condition(code: int) -> str:
    if code == 0:
        return "Clear"
    if code in (1, 2):
        return "Partly Cloudy"
    if code == 3:
        return "Overcast"
    if code in (45, 48):
        return "Fog"
    if code in (51, 53, 55, 56, 57):
        return "Drizzle"
    if code in (61, 63, 65, 66, 67, 80, 81, 82):
        return "Rain"
    if code in (71, 73, 75, 77, 85, 86):
        return "Snow"
    if code in (95, 96, 99):
        return "Thunderstorm"
    return "Mixed"


async def fetch_weather(lat: float = 36.7378, lon: float = -119.7871, location: str = "Fresno, CA") -> dict:
    """Real 7-day forecast from Open-Meteo (free, no key). Cached 20 min per location, falls back to estimate."""
    now = datetime.now(timezone.utc)
    key = (round(lat, 2), round(lon, 2))
    cached = _WEATHER_CACHE.get(key)
    if cached and (now - cached["ts"]).total_seconds() < 1200:
        return cached["data"]
    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            r = await client.get(
                "https://api.open-meteo.com/v1/forecast",
                params={
                    "latitude": lat,
                    "longitude": lon,
                    "current": "temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation_probability,weather_code",
                    "daily": "temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code",
                    "timezone": "auto",
                    "temperature_unit": "fahrenheit",
                    "wind_speed_unit": "mph",
                    "forecast_days": 7,
                },
            )
            r.raise_for_status()
            j = r.json()
        cur = j["current"]
        daily = j["daily"]
        days = []
        for i, date_str in enumerate(daily["time"][:7]):
            d = datetime.fromisoformat(date_str)
            days.append({
                "day": d.strftime("%a"),
                "high": round(daily["temperature_2m_max"][i]),
                "low": round(daily["temperature_2m_min"][i]),
                "rain": round(daily["precipitation_probability_max"][i] or 0),
                "icon": _wmo_icon(daily["weather_code"][i]),
            })
        rain_days = [dd for dd in days[:4] if dd["rain"] >= 50]
        if rain_days:
            tip = f"Rain likely {rain_days[0]['day']} ({rain_days[0]['rain']}% chance) — hold irrigation the day before to save water and avoid runoff."
        elif round(cur.get("relative_humidity_2m") or 0) < 35 and round(cur["temperature_2m"]) > 85:
            tip = "Hot and dry with no rain in sight — irrigate in the early morning to cut evaporation losses."
        else:
            tip = "No significant rain expected — keep to your normal smart-irrigation schedule."
        data = {
            "location": location,
            "temp_f": round(cur["temperature_2m"]),
            "condition": _wmo_condition(cur["weather_code"]),
            "humidity": round(cur.get("relative_humidity_2m") or 0),
            "wind_mph": round(cur.get("wind_speed_10m") or 0),
            "rain_chance": round(cur.get("precipitation_probability") or 0),
            "forecast": days,
            "watering_tip": tip,
            "source": "live",
        }
        _WEATHER_CACHE[key] = {"data": data, "ts": now}
        return data
    except Exception:  # noqa: BLE001
        logger.warning("Weather fetch failed, using fallback")
        return {**_WEATHER_FALLBACK, "location": location}


async def geocode_location(query: str) -> List[dict]:
    """Resolve a place name to coordinates via Open-Meteo's free geocoding API."""
    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            r = await client.get(
                "https://geocoding-api.open-meteo.com/v1/search",
                params={"name": query, "count": 5, "language": "en", "format": "json"},
            )
            r.raise_for_status()
            results = r.json().get("results") or []
    except Exception:  # noqa: BLE001
        logger.warning("Geocoding failed for %r", query)
        return []
    out = []
    for g in results:
        parts = [g.get("name"), g.get("admin1"), g.get("country")]
        label = ", ".join([p for p in parts if p])
        out.append({
            "label": label,
            "name": g.get("name"),
            "country": g.get("country"),
            "admin1": g.get("admin1"),
            "latitude": g.get("latitude"),
            "longitude": g.get("longitude"),
        })
    return out


@api_router.get("/weather")
async def weather():
    return await fetch_weather()


@api_router.get("/weather/lookup")
async def weather_lookup(q: str):
    """Search any location and return live weather + 7-day forecast for the best match."""
    q = (q or "").strip()
    if not q:
        raise HTTPException(status_code=400, detail="Please enter a location to search.")
    matches = await geocode_location(q)
    if not matches and "," in q:
        # Retry with just the city part, e.g. "Fresno, CA" -> "Fresno"
        matches = await geocode_location(q.split(",")[0].strip())
    if not matches:
        raise HTTPException(status_code=404, detail=f"No location found for '{q}'. Try a city or town name.")
    top = matches[0]
    wx = await fetch_weather(top["latitude"], top["longitude"], top["label"])
    return {"weather": wx, "matched": top, "alternatives": matches[1:]}


# ---------------------------------------------------------------------------
# Garden routes
# ---------------------------------------------------------------------------
@api_router.get("/garden")
async def list_garden(user: dict = Depends(get_current_user)):
    docs = await db.garden.find({"user_id": user["id"]}).sort("created_at", -1).to_list(500)
    for d in docs:
        d["id"] = str(d.pop("_id"))
    return docs


@api_router.post("/garden")
async def add_garden_plant(payload: GardenPlantInput, user: dict = Depends(get_current_user)):
    doc = payload.model_dump()
    doc["user_id"] = user["id"]
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    result = await db.garden.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    doc.pop("_id", None)
    return doc


@api_router.put("/garden/{plant_id}")
async def update_garden_plant(plant_id: str, payload: GardenPlantUpdate, user: dict = Depends(get_current_user)):
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")
    result = await db.garden.update_one(
        {"_id": ObjectId(plant_id), "user_id": user["id"]}, {"$set": updates}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Plant not found")
    doc = await db.garden.find_one({"_id": ObjectId(plant_id)})
    doc["id"] = str(doc.pop("_id"))
    return doc


@api_router.delete("/garden/{plant_id}")
async def delete_garden_plant(plant_id: str, user: dict = Depends(get_current_user)):
    result = await db.garden.delete_one({"_id": ObjectId(plant_id), "user_id": user["id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Plant not found")
    return {"ok": True}


@api_router.get("/impact")
async def impact(user: dict = Depends(get_current_user)):
    count = await db.garden.count_documents({"user_id": user["id"]})
    docs = await db.garden.find({"user_id": user["id"]}).to_list(500)
    avg_health = round(sum(d.get("health_score", 0) for d in docs) / count) if count else 0
    base = max(count, 1)
    return {
        "plants_tracked": count,
        "avg_health": avg_health,
        "water_saved_gal": base * 124 + 60,
        "food_grown_lbs": base * 8,
        "compost_used_lbs": base * 15,
        "fertilizer_reduced_pct": min(50, base * 6 + 8),
        "co2_offset_lbs": base * 11,
        "monthly_water": [
            {"month": "Jan", "saved": base * 80, "used": base * 140},
            {"month": "Feb", "saved": base * 95, "used": base * 130},
            {"month": "Mar", "saved": base * 110, "used": base * 120},
            {"month": "Apr", "saved": base * 130, "used": base * 110},
            {"month": "May", "saved": base * 145, "used": base * 100},
            {"month": "Jun", "saved": base * 160, "used": base * 95},
        ],
        "resource_breakdown": [
            {"name": "Water Saved", "value": 40},
            {"name": "Compost Used", "value": 28},
            {"name": "Fertilizer Reduced", "value": 22},
            {"name": "Food Grown", "value": 10},
        ],
    }


# ---------------------------------------------------------------------------
# AI routes
# ---------------------------------------------------------------------------
SCAN_SYSTEM = (
    "You are GreenGuide, an expert botanist and plant pathologist. Analyze the plant photo and "
    "respond with ONLY a JSON object, no prose. Keys: plant_name (string), scientific_name (string), "
    "confidence (integer 0-100), health_status (one of: Healthy, Mild Issues, Needs Attention, Critical), "
    "issue_detected (string, 'None' if healthy), care_summary (string, one sentence), "
    "next_steps (array of 3-5 short action strings)."
)

DOCTOR_SYSTEM = (
    "You are GreenGuide's AI Plant Doctor. Diagnose the plant problem from the symptoms and/or photo. "
    "Respond with ONLY a JSON object. Keys: diagnosis (string), severity (one of: Low, Moderate, High), "
    "likely_causes (array of strings), fix_plan (array of 4-6 clear step strings), "
    "prevention (array of 2-4 strings), recommended_products (array of strings)."
)

NUTRITION_SYSTEM = (
    "You are GreenGuide's Nutrition Advisor. Given a plant and soil, recommend nutrition. "
    "Respond with ONLY a JSON object. Keys: fertilizer (string), npk_ratio (string), compost (string), "
    "soil_amendments (array of strings), organic_alternatives (array of strings), "
    "schedule (string), where_to_buy (array of strings)."
)

CHAT_SYSTEM = (
    "You are GreenGuide, a warm, knowledgeable AI garden copilot. Give practical, encouraging gardening "
    "advice about plant care, watering, soil, pests, fertilizer, and harvesting. Keep answers concise "
    "and friendly. Use plain text, short paragraphs or bullet points."
)


@api_router.post("/ai/scan")
async def ai_scan(payload: ScanInput, user: dict = Depends(get_current_user)):
    data = await call_ai_json(
        SCAN_SYSTEM,
        "Identify this plant and assess its health from the photo. Return the JSON only.",
        image_base64=payload.image_base64,
    )
    await db.scans.insert_one({
        "user_id": user["id"], "result": data, "created_at": datetime.now(timezone.utc).isoformat()
    })
    return data


CROP_LAB_SYSTEM = (
    "You are GreenGuide CropLab, an advanced AI crop-intelligence vision system used by farms, packers and "
    "agribusiness for quality and authenticity screening. Analyze the produce/plant photo and respond with "
    "ONLY a JSON object, no prose. Keys: "
    "species (string), variety (likely cultivar/variety, string), confidence (integer 0-100), "
    "gmo_assessment (object with: likelihood one of [Unlikely, Possible, Likely, Indeterminate], "
    "confidence integer 0-100, reasoning string), "
    "organic_likelihood (one of [Low, Medium, High]), "
    "quality_grade (one of [Premium, Grade A, Grade B, Grade C]), "
    "ripeness (string), freshness_score (integer 0-100), shelf_life_days (integer), "
    "contamination_risk (one of [Low, Moderate, High]), "
    "defects (array of short strings, [] if none), "
    "nutrition_highlights (array of short strings), "
    "market_value_note (string, one sentence), "
    "disclaimer (string: note GMO/organic status from a photo is an AI estimate, not a certified lab test). "
    "Base GMO/organic estimates on visible morphology, uniformity and commercial-variety knowledge; be honest about uncertainty."
)


@api_router.post("/ai/crop-lab")
async def ai_crop_lab(payload: CropLabInput, user: dict = Depends(get_current_user)):
    data = await call_ai_json(
        CROP_LAB_SYSTEM,
        "Run a full crop-intelligence analysis on this produce/plant photo: identify species & variety, "
        "estimate GMO likelihood, organic likelihood, quality grade, ripeness, freshness, contamination "
        "risk and nutrition. Return the JSON only.",
        image_base64=payload.image_base64,
    )
    await db.crop_lab.insert_one({
        "user_id": user["id"], "result": data, "created_at": datetime.now(timezone.utc).isoformat()
    })
    return data


@api_router.post("/ai/doctor")
async def ai_doctor(payload: DoctorInput, user: dict = Depends(get_current_user)):
    prompt = f"Plant: {payload.plant_name or 'unknown'}. Symptoms described: {payload.symptoms or 'see photo'}. Diagnose and return JSON only."
    data = await call_ai_json(DOCTOR_SYSTEM, prompt, image_base64=payload.image_base64)
    return data


@api_router.post("/ai/nutrition")
async def ai_nutrition(payload: NutritionInput, user: dict = Depends(get_current_user)):
    prompt = (
        f"Plant: {payload.plant_name}. Current soil type: {payload.soil_type or 'unknown'}. "
        f"Goal: {payload.goal}. Recommend nutrition and return JSON only."
    )
    data = await call_ai_json(NUTRITION_SYSTEM, prompt)
    return data


@api_router.post("/ai/chat")
async def ai_chat(payload: ChatInput, user: dict = Depends(get_current_user)):
    history = await db.chat_messages.find(
        {"user_id": user["id"], "session_id": payload.session_id}
    ).sort("created_at", 1).to_list(20)
    context = ""
    if payload.plant_context:
        context += f"The user is asking about their plant: {payload.plant_context}.\n"
    for m in history[-8:]:
        context += f"{m['role'].capitalize()}: {m['content']}\n"
    prompt = f"{context}User: {payload.message}\nGreenGuide:"

    reply = await call_ai_text(CHAT_SYSTEM, prompt, f"chat-{user['id']}-{payload.session_id}")

    now = datetime.now(timezone.utc).isoformat()
    await db.chat_messages.insert_many([
        {"user_id": user["id"], "session_id": payload.session_id, "role": "user", "content": payload.message, "created_at": now},
        {"user_id": user["id"], "session_id": payload.session_id, "role": "assistant", "content": reply, "created_at": now},
    ])
    return {"reply": reply}


@api_router.get("/ai/chat/{session_id}")
async def chat_history(session_id: str, user: dict = Depends(get_current_user)):
    msgs = await db.chat_messages.find(
        {"user_id": user["id"], "session_id": session_id}
    ).sort("created_at", 1).to_list(200)
    return [{"role": m["role"], "content": m["content"]} for m in msgs]


class TTSInput(BaseModel):
    text: str
    voice: str = "sage"


@api_router.post("/ai/tts")
async def ai_tts(payload: TTSInput, user: dict = Depends(get_current_user)):
    if not openai_client:
        raise HTTPException(status_code=503, detail="Voice service not configured")
    text = (payload.text or "").strip()[:4000]
    if not text:
        raise HTTPException(status_code=400, detail="No text to read")
    try:
        resp = await openai_client.audio.speech.create(
            model=OPENAI_TTS_MODEL,
            voice=payload.voice,
            input=text,
        )
        audio_bytes = resp.content
        return {"audio_base64": base64.b64encode(audio_bytes).decode("utf-8"), "mime": "audio/mpeg"}
    except Exception as e:  # noqa: BLE001
        logger.exception("TTS failed")
        raise HTTPException(status_code=502, detail=f"Voice generation failed: {e}")


# ---------------------------------------------------------------------------
# Farm Command Center routes
# ---------------------------------------------------------------------------
def _field_status(soil_moisture: int, health: int) -> str:
    if soil_moisture < 22:
        return "Needs Water"
    if health < 60:
        return "Alert"
    return "Optimal"


def _field_note(soil_moisture: int, health: int) -> str:
    if soil_moisture < 22:
        return f"Soil moisture low at {soil_moisture}% — schedule irrigation within 24h to protect yield."
    if soil_moisture > 55:
        return f"Soil saturated at {soil_moisture}% — hold irrigation to avoid waterlogging and runoff."
    if health < 60:
        return "Crop health below target — scout for pests or nutrient deficiency."
    return "Conditions optimal — maintain the current irrigation and nutrition schedule."


def _derive_field(doc: dict) -> dict:
    doc["status"] = _field_status(doc["soil_moisture"], doc["health"])
    doc["ndvi"] = round(min(0.9, doc["health"] / 100 * 0.9), 2)
    doc["yield_forecast_tons"] = round(doc["area_acres"] * (doc["health"] / 100) * 3.2)
    doc["ai_note"] = _field_note(doc["soil_moisture"], doc["health"])
    return doc


async def _ensure_fields(user_id: str):
    if await db.farm_fields.count_documents({"user_id": user_id}) == 0:
        now = datetime.now(timezone.utc).isoformat()
        docs = []
        for idx, f in enumerate(FARM_FIELDS):
            d = {k: v for k, v in f.items() if k != "id"}
            d.update({"user_id": user_id, "order": idx, "created_at": now})
            docs.append(d)
        if docs:
            await db.farm_fields.insert_many(docs)


async def _list_fields(user_id: str):
    await _ensure_fields(user_id)
    docs = await db.farm_fields.find({"user_id": user_id}).sort("order", 1).to_list(200)
    out = []
    for d in docs:
        d["id"] = str(d.pop("_id"))
        d.pop("user_id", None)
        out.append(d)
    return out


@api_router.get("/farm/overview")
async def farm_overview(user: dict = Depends(get_current_user)):
    fields = await _list_fields(user["id"])
    n = len(fields) or 1
    alerts = [f for f in fields if f["status"] in ("Alert", "Needs Water")]
    return {
        "farm_name": "My Farm",
        "fields": fields,
        "kpis": {
            "total_acres": sum(f["area_acres"] for f in fields),
            "avg_health": round(sum(f["health"] for f in fields) / n),
            "yield_forecast_tons": sum(f["yield_forecast_tons"] for f in fields),
            "active_alerts": len(alerts),
            "water_saved_pct": 37,
            "labor_saved_pct": 28,
        },
    }


@api_router.get("/farm/fields")
async def list_farm_fields(user: dict = Depends(get_current_user)):
    return await _list_fields(user["id"])


class FieldInput(BaseModel):
    name: str
    crop: str = "Mixed"
    emoji: str = "🌾"
    area_acres: int = 40
    growth_stage: str = "Vegetative"
    soil_moisture: int = 35
    health: int = 80
    soil_temp_f: int = 72


class FieldUpdate(BaseModel):
    name: Optional[str] = None
    crop: Optional[str] = None
    emoji: Optional[str] = None
    area_acres: Optional[int] = None
    growth_stage: Optional[str] = None
    soil_moisture: Optional[int] = None
    health: Optional[int] = None
    soil_temp_f: Optional[int] = None


@api_router.post("/farm/fields")
async def create_farm_field(payload: FieldInput, user: dict = Depends(get_current_user)):
    await _ensure_fields(user["id"])
    last = await db.farm_fields.find({"user_id": user["id"]}).sort("order", -1).limit(1).to_list(1)
    order = (last[0]["order"] + 1) if last else 0
    doc = {
        "user_id": user["id"],
        "name": payload.name,
        "crop": payload.crop,
        "emoji": payload.emoji,
        "area_acres": max(1, min(100000, payload.area_acres)),
        "growth_stage": payload.growth_stage,
        "soil_moisture": max(5, min(60, payload.soil_moisture)),
        "health": max(20, min(100, payload.health)),
        "soil_temp_f": payload.soil_temp_f,
        "yield_vs_avg_pct": 0,
        "last_irrigated": "—",
        "order": order,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    _derive_field(doc)
    res = await db.farm_fields.insert_one(doc)
    doc["id"] = str(res.inserted_id)
    doc.pop("user_id", None)
    doc.pop("_id", None)
    await log_activity(user["id"], "field_added", f"Added {payload.name} ({payload.crop}, {doc['area_acres']} acres)", payload.name)
    return doc


@api_router.put("/farm/fields/{field_id}")
async def update_farm_field(field_id: str, payload: FieldUpdate, user: dict = Depends(get_current_user)):
    field = await db.farm_fields.find_one({"_id": ObjectId(field_id), "user_id": user["id"]})
    if not field:
        raise HTTPException(status_code=404, detail="Field not found")
    field.update({k: v for k, v in payload.model_dump().items() if v is not None})
    field["soil_moisture"] = max(5, min(60, field["soil_moisture"]))
    field["health"] = max(20, min(100, field["health"]))
    field["area_acres"] = max(1, min(100000, field["area_acres"]))
    _derive_field(field)
    field.pop("_id", None)
    await db.farm_fields.update_one({"_id": ObjectId(field_id)}, {"$set": field})
    field["id"] = field_id
    field.pop("user_id", None)
    await log_activity(user["id"], "field_updated", f"Updated {field['name']}", field["name"])
    return field


@api_router.delete("/farm/fields/{field_id}")
async def delete_farm_field(field_id: str, user: dict = Depends(get_current_user)):
    field = await db.farm_fields.find_one({"_id": ObjectId(field_id), "user_id": user["id"]})
    res = await db.farm_fields.delete_one({"_id": ObjectId(field_id), "user_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Field not found")
    if field:
        await log_activity(user["id"], "field_removed", f"Removed {field['name']}", field["name"])
    return {"ok": True}


@api_router.get("/farm/market")
async def farm_market(user: dict = Depends(get_current_user)):
    return MARKET


@api_router.get("/farm/enterprise")
async def farm_enterprise(user: dict = Depends(get_current_user)):
    return ENTERPRISE


@api_router.get("/farm/offline-recommendations")
async def offline_recs(user: dict = Depends(get_current_user)):
    return OFFLINE_RECOMMENDATIONS


@api_router.post("/farm/satellite-sync")
async def satellite_sync(user: dict = Depends(get_current_user)):
    """Simulate an offline-first satellite uplink delivering data packets."""
    total_kb = sum(p["size_kb"] for p in SATELLITE_PACKETS)
    return {
        "status": "synced",
        "link": "LEO satellite uplink",
        "synced_at": datetime.now(timezone.utc).isoformat(),
        "latency_ms": 740,
        "total_kb": total_kb,
        "packets": SATELLITE_PACKETS,
        "message": "Edge AI updated with the latest imagery, soil and market data over satellite.",
    }


class IrrigateInput(BaseModel):
    field_id: str
    inches: float = 0.8


@api_router.post("/farm/irrigate")
async def irrigate(payload: IrrigateInput, user: dict = Depends(get_current_user)):
    field = await db.farm_fields.find_one({"_id": ObjectId(payload.field_id), "user_id": user["id"]})
    if not field:
        raise HTTPException(status_code=404, detail="Field not found")
    added = int(payload.inches * 18)
    new_moisture = min(60, field["soil_moisture"] + added)
    gallons = int(payload.inches * field["area_acres"] * 27154)
    status = _field_status(new_moisture, field["health"])
    note = _field_note(new_moisture, field["health"])
    await db.farm_fields.update_one(
        {"_id": ObjectId(payload.field_id)},
        {"$set": {"soil_moisture": new_moisture, "status": status, "ai_note": note, "last_irrigated": "just now"}},
    )
    await log_activity(user["id"], "irrigated", f"Irrigated {field['name']} · {gallons:,} gal · moisture {field['soil_moisture']}%→{new_moisture}%", field["name"])
    return {
        "field_id": payload.field_id,
        "new_soil_moisture": new_moisture,
        "water_used_gal": gallons,
        "message": f"Smart irrigation applied to {field['name']}: {payload.inches}\" precisely where sensors show deficit.",
    }


FARM_ADVISOR_SYSTEM = (
    "You are GreenGuide's farm agronomy advisor for commercial growers. Give precise, practical, "
    "regenerative-agriculture guidance on irrigation, soil health, crop nutrition, pests, weather risk "
    "and harvest/market timing. Be concise and actionable. Use plain text with short bullet points."
)


class FarmAdvisorInput(BaseModel):
    question: str
    field_context: Optional[str] = ""


@api_router.post("/ai/farm-advisor")
async def farm_advisor(payload: FarmAdvisorInput, user: dict = Depends(get_current_user)):
    prompt = f"Farm context: {payload.field_context or 'mixed row crops'}.\nQuestion: {payload.question}"
    reply = await call_ai_text(FARM_ADVISOR_SYSTEM, prompt, f"farm-{user['id']}-{secrets.token_hex(4)}")
    return {"reply": reply}


@api_router.get("/farm/sim-crops")
async def sim_crops(user: dict = Depends(get_current_user)):
    return [{"key": k, **v} for k, v in SIM_CROPS.items()]


class SimInput(BaseModel):
    crop: str = "Corn"
    irrigation: str = "ai_smart"   # ai_smart | high | low
    fertilizer: str = "regenerative"  # chemical | balanced | regenerative
    climate: str = "temperate"     # arid | temperate | tropical
    acres: int = 100


@api_router.post("/farm/simulate")
async def simulate(payload: SimInput, user: dict = Depends(get_current_user)):
    if payload.crop not in SIM_CROPS:
        raise HTTPException(status_code=400, detail="Unknown crop")
    acres = max(1, min(5000, payload.acres))
    seed = abs(hash((payload.crop, payload.irrigation, payload.fertilizer, payload.climate, acres))) % (2**31)

    chosen = run_season(payload.crop, payload.irrigation, payload.fertilizer, payload.climate, acres, seed)
    baseline = run_season(payload.crop, "high", "chemical", payload.climate, acres, seed)

    def pct(new, old):
        return round((new - old) / old * 100) if old else 0

    bw, cw = baseline["water_used_gal"], chosen["water_used_gal"]
    return {
        "crop": payload.crop,
        "emoji": SIM_CROPS[payload.crop]["emoji"],
        "acres": acres,
        "result": chosen,
        "baseline": baseline,
        "comparison": {
            "water_saved_pct": max(0, round((bw - cw) / bw * 100)) if bw else 0,
            "water_saved_gal": max(0, bw - cw),
            "yield_change_pct": pct(chosen["yield_tons"], baseline["yield_tons"]),
            "profit_change_pct": pct(chosen["profit"], baseline["profit"]),
            "sustainability_gain": chosen["sustainability"] - baseline["sustainability"],
        },
    }


# ---------------------------------------------------------------------------
# Farm activity log, tasks & AI briefing
# ---------------------------------------------------------------------------
async def log_activity(user_id: str, kind: str, message: str, field: str = ""):
    try:
        await db.farm_activity.insert_one({
            "user_id": user_id,
            "kind": kind,
            "message": message,
            "field": field,
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
    except Exception:  # noqa: BLE001
        logger.warning("activity log insert failed")


@api_router.get("/farm/activity")
async def farm_activity(user: dict = Depends(get_current_user)):
    docs = await db.farm_activity.find({"user_id": user["id"]}).sort("created_at", -1).limit(25).to_list(25)
    for d in docs:
        d["id"] = str(d.pop("_id"))
        d.pop("user_id", None)
    return docs


class TaskInput(BaseModel):
    title: str
    field: str = ""
    priority: str = "Medium"  # High | Medium | Low


class TaskUpdate(BaseModel):
    done: Optional[bool] = None
    title: Optional[str] = None
    priority: Optional[str] = None


@api_router.get("/farm/tasks")
async def list_tasks(user: dict = Depends(get_current_user)):
    docs = await db.farm_tasks.find({"user_id": user["id"]}).sort("created_at", -1).to_list(200)
    out = []
    for d in docs:
        d["id"] = str(d.pop("_id"))
        d.pop("user_id", None)
        out.append(d)
    out.sort(key=lambda t: (t.get("done", False), {"High": 0, "Medium": 1, "Low": 2}.get(t.get("priority"), 1)))
    return out


@api_router.post("/farm/tasks")
async def create_task(payload: TaskInput, user: dict = Depends(get_current_user)):
    doc = {
        "user_id": user["id"],
        "title": payload.title.strip(),
        "field": payload.field,
        "priority": payload.priority,
        "done": False,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    res = await db.farm_tasks.insert_one(doc)
    doc["id"] = str(res.inserted_id)
    doc.pop("_id", None)
    doc.pop("user_id", None)
    return doc


@api_router.put("/farm/tasks/{task_id}")
async def update_task(task_id: str, payload: TaskUpdate, user: dict = Depends(get_current_user)):
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="Nothing to update")
    res = await db.farm_tasks.update_one({"_id": ObjectId(task_id), "user_id": user["id"]}, {"$set": updates})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Task not found")
    return {"ok": True, **updates}


@api_router.delete("/farm/tasks/{task_id}")
async def delete_task(task_id: str, user: dict = Depends(get_current_user)):
    res = await db.farm_tasks.delete_one({"_id": ObjectId(task_id), "user_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Task not found")
    return {"ok": True}


@api_router.post("/farm/tasks/suggest")
async def suggest_tasks(user: dict = Depends(get_current_user)):
    """Create field-aware agronomy tasks from current field conditions + weather (rule-based)."""
    fields = await _list_fields(user["id"])
    wx = await fetch_weather()
    rain_soon = any(d["rain"] >= 50 for d in wx.get("forecast", [])[:3])
    existing = {t["title"] async for t in db.farm_tasks.find({"user_id": user["id"], "done": False})}
    created = []
    for f in fields:
        title = None
        priority = "Medium"
        if f["status"] == "Needs Water" and not rain_soon:
            title = f"Irrigate {f['name']} — soil moisture at {f['soil_moisture']}%"
            priority = "High"
        elif f["status"] == "Needs Water" and rain_soon:
            title = f"Hold irrigation on {f['name']} — rain expected within 3 days"
            priority = "Medium"
        elif f["status"] == "Alert":
            title = f"Scout {f['name']} for pests / nutrient deficiency (health {f['health']}%)"
            priority = "High"
        elif f["soil_moisture"] > 55:
            title = f"Check drainage on {f['name']} — soil saturated at {f['soil_moisture']}%"
            priority = "Medium"
        if title and title not in existing:
            doc = {
                "user_id": user["id"], "title": title, "field": f["name"],
                "priority": priority, "done": False,
                "created_at": datetime.now(timezone.utc).isoformat(),
            }
            res = await db.farm_tasks.insert_one(doc)
            doc["id"] = str(res.inserted_id)
            doc.pop("_id", None)
            doc.pop("user_id", None)
            created.append(doc)
            existing.add(title)
    return {"created": created, "count": len(created)}


FARM_BRIEFING_SYSTEM = (
    "You are GreenGuide's farm operations AI. Given real field telemetry and the local weather forecast, "
    "write a short, sharp daily briefing for the grower. Structure it as: a one-line summary, then 3-5 "
    "prioritized action bullets (most urgent first), then a one-line opportunity or market/timing note. "
    "Be specific, reference field names and numbers, and keep it under 150 words. Plain text, no markdown headers."
)


@api_router.post("/farm/briefing")
async def farm_briefing(user: dict = Depends(get_current_user)):
    fields = await _list_fields(user["id"])
    wx = await fetch_weather()
    field_lines = "\n".join(
        f"- {f['name']}: {f['crop']}, {f['area_acres']} acres, {f['growth_stage']} stage, "
        f"health {f['health']}%, soil moisture {f['soil_moisture']}%, status {f['status']}"
        for f in fields
    ) or "- No fields yet."
    fc = ", ".join(f"{d['day']} {d['high']}/{d['low']}°F {d['rain']}% rain" for d in wx.get("forecast", [])[:4])
    prompt = (
        f"Weather at {wx['location']}: now {wx['temp_f']}°F, {wx['condition']}, humidity {wx['humidity']}%, "
        f"rain chance {wx['rain_chance']}%. Forecast: {fc}.\n\nFields:\n{field_lines}\n\n"
        "Write today's farm briefing."
    )
    reply = await call_ai_text(FARM_BRIEFING_SYSTEM, prompt, f"briefing-{user['id']}-{secrets.token_hex(3)}")
    return {"briefing": reply, "weather": wx, "generated_at": datetime.now(timezone.utc).isoformat()}


@api_router.get("/")
async def root():
    return {"message": "GreenGuide API is growing 🌱"}
# ---------------------------------------------------------------------------
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    await db.email_verifications.create_index("email", unique=True)
    await db.email_verifications.create_index("expires_at", expireAfterSeconds=0)
    admin_email = os.environ.get("ADMIN_EMAIL", "demo@agropal.com").lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "demo1234")
    existing = await db.users.find_one({"email": admin_email})
    if existing is None:
        await db.users.insert_one({
            "name": "Demo Gardener",
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "role": "admin",
            "verified": True,
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info("Seeded admin user %s", admin_email)
    else:
        updates = {}
        if not verify_password(admin_password, existing["password_hash"]):
            updates["password_hash"] = hash_password(admin_password)
        if not existing.get("verified"):
            updates["verified"] = True
        if updates:
            await db.users.update_one({"email": admin_email}, {"$set": updates})


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
