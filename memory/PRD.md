# AGROPal — Product Requirements Document

## Original Problem Statement
Build a polished AI-powered garden + agriculture copilot (originally "FloraAI"/"AGROPal"). Help people
and farmers identify plants, diagnose problems, find nutrients, manage water/soil, and grow more with
less. User chose the name **AGROPal**, AI via **Gemini 3.1 Pro** (vision + chat), AI photo analysis,
email+password auth. Second request: elevate into a serious agriculture platform — make it useful for
farmers and large corporations, add a 4-slide demo slideshow, and a satellite/offline simulation.

## Architecture
- **Backend**: FastAPI + MongoDB (Motor). JWT Bearer auth (bcrypt). AI via emergentintegrations
  (LlmChat, provider=gemini, model=gemini-3.1-pro-preview) using EMERGENT_LLM_KEY.
- **Frontend**: React 19 + React Router + Tailwind (custom earthy theme: Cormorant Garamond / Outfit /
  Caveat fonts), Recharts, lucide-react, sonner. Bearer token in localStorage ('agropal_token').
- Auth: /api/auth/register|login|me. Demo: demo@agropal.com / demo1234.

## User Personas
1. Home & market gardeners — plant ID, doctor, reminders, store finder.
2. Family & co-op farms — field irrigation, soil health, market timing.
3. Enterprise / agribusiness — multi-field satellite monitoring, yield forecasting at scale.

## Implemented (June 2026)

### LLM provider swap → user's own keys (Aug 15, 2026)
- Migrated off the Emergent universal key (emergentintegrations) to the user's **own native provider keys** in backend/.env.
- **Anthropic `claude-sonnet-5`** (native `anthropic` SDK) → vision + structured JSON: Scanner (/ai/scan), CropLab (/ai/crop-lab), Doctor (/ai/doctor), Nutrition (/ai/nutrition).
- **Kimi/Moonshot `kimi-k3`** (OpenAI-compatible SDK, base_url https://api.moonshot.ai/v1) → text: chat (/ai/chat), farm-advisor, farm briefing. NOTE: kimi-k3 only allows temperature=1 (omit override).
- **OpenAI `gpt-4o-mini-tts`** (native `openai` SDK) → voice TTS (/ai/tts), voices sage/onyx.
- Keys/models configurable via env: ANTHROPIC_API_KEY, OPENAI_API_KEY, KIMI_API_KEY, KIMI_BASE_URL, ANTHROPIC_MODEL, KIMI_MODEL, OPENAI_TTS_MODEL.
- All 7 AI endpoints tested live and passing. Google AdSense verification script (ca-pub-7966125619756477) added to index.html <head>.

### Forgot password + live camera (June 24, 2026)
- Password reset via emailed 6-digit code: POST /auth/forgot-password (no email enumeration), /auth/reset-password (expiry, single-use, bcrypt). Frontend /forgot-password 2-step page + login link.
- Reusable CameraCapture modal (getUserMedia, graceful fallback) on Scanner, CropLab, Doctor.


### Farm OS upgrade (June 15, 2026) — "make Farm OS a lot better"
- **AI Farm Briefing** (POST /api/farm/briefing): Gemini-generated daily plan from real field telemetry + live weather.
- **Real weather** (GET /api/weather): live 7-day forecast via Open-Meteo (free, no key), 20-min cache, static fallback (source flag). Powers a weather-driven irrigation strip + watering tip.
- **Agronomy Tasks** (GET/POST/PUT/DELETE /api/farm/tasks, POST /api/farm/tasks/suggest): full task CRUD + rule-based task suggestions from field conditions & weather. New "Tasks" tab + FarmTasks.js.
- **Activity log** (GET /api/farm/activity): persisted events for add/edit/delete/irrigate, shown as "Recent activity" on Fields tab.
- **Field edit**: PUT wired into UI via shared add/edit modal (pencil icon per card).
- **Fixed**: Enterprise tab had no render branch — now renders FarmEnterprise.
- Tests: backend 22/22 pass; frontend e2e pass (iteration_3.json).

- **Landing page** — hero, 8 feature cards, **4-slide demo slideshow**, mission band, problem/impact
  sections, audience segments, CTA.
- **Auth** — JWT register/login, protected routes, demo seed account.
- **Plant Scanner** — photo upload → Gemini vision → name/health/issue/next-steps; add-to-garden.
- **Plant Encyclopedia** — 12 plants, search + season filter, detail modal with full care data + seasonal tags.
- **AI Plant Doctor** — symptoms/photo → diagnosis, severity, causes, fix plan, prevention, products.
- **Nutrition Advisor** — fertilizer/NPK/compost/amendments/organic/where-to-buy.
- **My Garden** — CRUD, growth stage, health score, watering, notes, weather-aware watering strip.
- **Local Store Finder** — 6 demo stores with supply filters.
- **Impact Dashboard** — water saved / food grown / compost / fertilizer charts (Recharts).
- **Ask My Plant / AGROPal Copilot** — floating AI chat (garden + farm).
- **Farm OS Command Center** — 4 tabs: Fields overview (NDVI/moisture/yield/AI notes), Smart Irrigation
  (sensor gauges + irrigate action + AI agronomy advisor), **Satellite & Offline** (online/offline toggle,
  animated satellite sync with data packets, offline edge-AI recommendations), Market intelligence
  (prices, trends, demand, buyer matching). Plus audience segments + expected-impact table.

## Status
- Backend: 22/22 automated tests pass. Frontend: all e2e flows pass (iteration_2.json). No open bugs.

## Backlog / Next Action Items
- P1: Persist farm fields per-user in MongoDB (currently demo data); add field create/edit.
- P1: Care reminders / notifications & growth timeline history for My Garden.
- P2: Real geolocation + maps for Store Finder; real weather API integration.
- P2: Stream chat responses (SSE) for the copilot and farm advisor.
- P2: Split server.py into routers; migrate to FastAPI lifespan handlers; tighten CORS for prod.
- P3: Enterprise multi-farm/org accounts & role-based access; equipment-sharing community network.
