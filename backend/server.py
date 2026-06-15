from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import json
import re
import logging
import secrets
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Annotated, Any

import bcrypt
import jwt
from bson import ObjectId
from fastapi import FastAPI, APIRouter, HTTPException, Request, Depends
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, ConfigDict, BeforeValidator, EmailStr

from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent

from seed_data import PLANTS, STORES, FARM_FIELDS, MARKET, OFFLINE_RECOMMENDATIONS, SATELLITE_PACKETS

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

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger("agropal")

app = FastAPI(title="AGROPal API")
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
# Pydantic models
# ---------------------------------------------------------------------------
class RegisterInput(BaseModel):
    name: str
    email: EmailStr
    password: str


class LoginInput(BaseModel):
    email: EmailStr
    password: str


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
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=503, detail="AI service not configured")
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=f"agropal-{secrets.token_hex(6)}",
        system_message=system_message,
    ).with_model(AI_PROVIDER, AI_MODEL)

    file_contents = None
    if image_base64:
        clean = image_base64.split(",", 1)[1] if image_base64.startswith("data:") else image_base64
        file_contents = [ImageContent(image_base64=clean)]

    user_msg = UserMessage(text=prompt, file_contents=file_contents)
    try:
        response = await chat.send_message(user_msg)
    except Exception as e:  # noqa: BLE001
        logger.exception("AI call failed")
        raise HTTPException(status_code=502, detail=f"AI request failed: {e}")

    data = _extract_json(response if isinstance(response, str) else str(response))
    if data is None:
        raise HTTPException(status_code=502, detail="AI returned an unparseable response")
    return data


async def call_ai_text(system_message: str, prompt: str, session_id: str) -> str:
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=503, detail="AI service not configured")
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=session_id,
        system_message=system_message,
    ).with_model(AI_PROVIDER, AI_MODEL)
    try:
        return await chat.send_message(UserMessage(text=prompt))
    except Exception as e:  # noqa: BLE001
        logger.exception("AI chat failed")
        raise HTTPException(status_code=502, detail=f"AI request failed: {e}")


# ---------------------------------------------------------------------------
# Auth routes
# ---------------------------------------------------------------------------
@api_router.post("/auth/register")
async def register(payload: RegisterInput):
    email = payload.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Email already registered")
    doc = {
        "name": payload.name,
        "email": email,
        "password_hash": hash_password(payload.password),
        "role": "user",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    result = await db.users.insert_one(doc)
    uid = str(result.inserted_id)
    token = create_access_token(uid, email)
    return {"token": token, "user": {"id": uid, "name": payload.name, "email": email, "role": "user"}}


@api_router.post("/auth/login")
async def login(payload: LoginInput):
    email = payload.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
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


@api_router.get("/weather")
async def weather():
    return {
        "location": "Riverside, CA",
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
        "watering_tip": "Rain is likely Wednesday — hold off on watering Tuesday evening to avoid overwatering and save water.",
    }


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
    "You are AGROPal, an expert botanist and plant pathologist. Analyze the plant photo and "
    "respond with ONLY a JSON object, no prose. Keys: plant_name (string), scientific_name (string), "
    "confidence (integer 0-100), health_status (one of: Healthy, Mild Issues, Needs Attention, Critical), "
    "issue_detected (string, 'None' if healthy), care_summary (string, one sentence), "
    "next_steps (array of 3-5 short action strings)."
)

DOCTOR_SYSTEM = (
    "You are AGROPal's AI Plant Doctor. Diagnose the plant problem from the symptoms and/or photo. "
    "Respond with ONLY a JSON object. Keys: diagnosis (string), severity (one of: Low, Moderate, High), "
    "likely_causes (array of strings), fix_plan (array of 4-6 clear step strings), "
    "prevention (array of 2-4 strings), recommended_products (array of strings)."
)

NUTRITION_SYSTEM = (
    "You are AGROPal's Nutrition Advisor. Given a plant and soil, recommend nutrition. "
    "Respond with ONLY a JSON object. Keys: fertilizer (string), npk_ratio (string), compost (string), "
    "soil_amendments (array of strings), organic_alternatives (array of strings), "
    "schedule (string), where_to_buy (array of strings)."
)

CHAT_SYSTEM = (
    "You are AGROPal, a warm, knowledgeable AI garden copilot. Give practical, encouraging gardening "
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
    prompt = f"{context}User: {payload.message}\nAGROPal:"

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


# ---------------------------------------------------------------------------
# Farm Command Center routes
# ---------------------------------------------------------------------------
@api_router.get("/farm/overview")
async def farm_overview(user: dict = Depends(get_current_user)):
    fields = FARM_FIELDS
    total_acres = sum(f["area_acres"] for f in fields)
    avg_health = round(sum(f["health"] for f in fields) / len(fields))
    yield_total = sum(f["yield_forecast_tons"] for f in fields)
    alerts = [f for f in fields if f["status"] in ("Alert", "Needs Water")]
    return {
        "farm_name": "Green Valley Farms",
        "fields": fields,
        "kpis": {
            "total_acres": total_acres,
            "avg_health": avg_health,
            "yield_forecast_tons": yield_total,
            "active_alerts": len(alerts),
            "water_saved_pct": 37,
            "labor_saved_pct": 28,
        },
    }


@api_router.get("/farm/market")
async def farm_market(user: dict = Depends(get_current_user)):
    return MARKET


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
    field = next((f for f in FARM_FIELDS if f["id"] == payload.field_id), None)
    if not field:
        raise HTTPException(status_code=404, detail="Field not found")
    added = int(payload.inches * 18)
    new_moisture = min(60, field["soil_moisture"] + added)
    gallons = int(payload.inches * field["area_acres"] * 27154)
    return {
        "field_id": payload.field_id,
        "new_soil_moisture": new_moisture,
        "water_used_gal": gallons,
        "message": f"Smart irrigation queued for {field['name']}: {payload.inches}\" precisely where sensors show deficit.",
    }


FARM_ADVISOR_SYSTEM = (
    "You are AGROPal's farm agronomy advisor for commercial growers. Give precise, practical, "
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


@api_router.get("/")
async def root():
    return {"message": "AGROPal API is growing 🌱"}


# ---------------------------------------------------------------------------
# App wiring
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
    admin_email = os.environ.get("ADMIN_EMAIL", "demo@agropal.com").lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "demo1234")
    existing = await db.users.find_one({"email": admin_email})
    if existing is None:
        await db.users.insert_one({
            "name": "Demo Gardener",
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info("Seeded admin user %s", admin_email)
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_password)}})


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
