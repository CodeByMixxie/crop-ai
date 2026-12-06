"""Photo harvest check: sends a crop photo to an AI and returns a cleaned-up result.

Keys stay on the server. Uses Anthropic if ANTHROPIC_API_KEY is set, otherwise the
free Google Gemini key (GEMINI_API_KEY). With neither, a labelled demo result is returned.
"""
import base64
import io
import json
import os
from datetime import date

import httpx
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from PIL import Image

router = APIRouter()

MODEL = os.getenv("CLAUDE_MODEL", "claude-sonnet-5-5")
API_URL = os.getenv("ANTHROPIC_BASE_URL", "https://api.anthropic.com") + "/v1/messages"
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
GEMINI_URL = os.getenv("GEMINI_BASE_URL", "https://generativelanguage.googleapis.com") + "/v1beta/models/"
MAX_BYTES = 8 * 1024 * 1024

SYSTEM_PROMPT = """You are an agronomy assistant helping small farmers in India decide when to harvest.
Look only at what is visible in the photo. Never invent details. If the photo is not a crop plant, set "identified" to false.
If you are unsure, say so: use readiness "unclear" and confidence "low".
For problems (pests, disease, nutrient stress), list only what you can actually see.
For pesticides: suggest only if a problem is visible. Put non-chemical options first (for example neem oil or removing affected leaves). Any chemical suggestion must be a product type or active ingredient commonly approved in India, and its note must tell the farmer to follow the label dose and the pre-harvest interval.
For "crop", use the common English market name (for example Tomato, Wheat, Onion, Maize), not a long description.
Reply with JSON only, no other text, in exactly this shape:
{"identified":true,"crop":"","growthStage":"","readiness":"ready|almost|not_ready|unclear","daysToHarvestMin":0,"daysToHarvestMax":0,"confidence":"low|medium|high","signs":["visible evidence"],"problems":[{"name":"","severity":"low|medium|high"}],"pesticides":[{"name":"","forProblem":"","note":""}],"tips":["short practical tips"]}"""

DEMO_RESULT = {
    "identified": True, "crop": "Tomato (demo)", "growthStage": "Fruiting", "readiness": "almost",
    "daysToHarvestMin": 4, "daysToHarvestMax": 7, "confidence": "low",
    "signs": ["This is a demo result. It is not based on your photo."],
    "problems": [], "pesticides": [],
    "tips": ["Add GEMINI_API_KEY to backend/.env to analyse real photos."],
}


def _s(v, n=300):
    return v.strip()[:n] if isinstance(v, str) else ""


def _pick(v, allowed, default):
    return v if v in allowed else default


def _days(v):
    try:
        return max(0, min(365, round(float(v))))
    except (TypeError, ValueError):
        return 0


def normalize(raw):
    """Keep only the fields we expect. Never trust model output blindly."""
    readiness = _pick(raw.get("readiness"), ["ready", "almost", "not_ready", "unclear"], "unclear")
    lo, hi = _days(raw.get("daysToHarvestMin")), _days(raw.get("daysToHarvestMax"))
    if hi < lo:
        lo, hi = hi, lo
    if readiness == "ready":
        lo = hi = 0

    def items(key, limit, build):
        v = raw.get(key)
        out = [build(x) for x in v[:limit]] if isinstance(v, list) else []
        return [x for x in out if x]

    return {
        "identified": raw.get("identified") is not False,
        "crop": _s(raw.get("crop"), 60),
        "growthStage": _s(raw.get("growthStage"), 80),
        "readiness": readiness,
        "daysToHarvestMin": lo,
        "daysToHarvestMax": hi,
        "confidence": _pick(raw.get("confidence"), ["low", "medium", "high"], "low"),
        "signs": items("signs", 6, lambda s: _s(s) or None),
        "problems": items("problems", 5, lambda p: {
            "name": _s(p.get("name"), 80),
            "severity": _pick(p.get("severity"), ["low", "medium", "high"], "low"),
        } if isinstance(p, dict) and _s(p.get("name"), 80) else None),
        "pesticides": items("pesticides", 5, lambda p: {
            "name": _s(p.get("name"), 80),
            "forProblem": _s(p.get("forProblem"), 80),
            "note": _s(p.get("note")),
        } if isinstance(p, dict) and _s(p.get("name"), 80) else None),
        "tips": items("tips", 5, lambda t: _s(t) or None),
    }


def _finish(text):
    a, z = text.find("{"), text.rfind("}")
    try:
        parsed = json.loads(text[a:z + 1])
    except ValueError:
        raise HTTPException(502, "The AI reply couldn't be read. Try another photo.")
    return {"demo": False, "result": normalize(parsed)}


async def _gemini(key, b64, context):
    body = {
        "systemInstruction": {"parts": [{"text": SYSTEM_PROMPT}]},
        "contents": [{"role": "user", "parts": [
            {"inlineData": {"mimeType": "image/jpeg", "data": b64}},
            {"text": f"{context}\n\nAnalyse this crop photo and reply with the JSON."},
        ]}],
        "generationConfig": {"maxOutputTokens": 1200, "responseMimeType": "application/json"},
    }
    try:
        async with httpx.AsyncClient(timeout=60) as client:
            r = await client.post(f"{GEMINI_URL}{GEMINI_MODEL}:generateContent", json=body,
                                  headers={"x-goog-api-key": key})
    except httpx.HTTPError:
        raise HTTPException(502, "Couldn't reach the AI service. Try again.")
    if r.status_code == 429:
        raise HTTPException(502, "Free AI limit reached for now. Wait a minute and try again.")
    if r.status_code != 200:
        print("GEMINI ERROR:", r.status_code, r.text[:300])
        raise HTTPException(502, f"The AI service returned an error ({r.status_code}). Check your Gemini key.")
    try:
        return r.json()["candidates"][0]["content"]["parts"][0]["text"]
    except (KeyError, IndexError):
        raise HTTPException(502, "The AI reply couldn't be read. Try another photo.")


async def _anthropic(key, b64, context):
    body = {
        "model": MODEL,
        "max_tokens": 1200,
        "system": SYSTEM_PROMPT,
        "messages": [{"role": "user", "content": [
            {"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": b64}},
            {"type": "text", "text": f"{context}\n\nAnalyse this crop photo and reply with the JSON."},
        ]}],
    }
    try:
        async with httpx.AsyncClient(timeout=60) as client:
            r = await client.post(API_URL, json=body, headers={
                "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json"})
    except httpx.HTTPError:
        raise HTTPException(502, "Couldn't reach the AI service. Try again.")
    if r.status_code != 200:
        raise HTTPException(502, f"The AI service returned an error ({r.status_code}). Check your Anthropic key and credit.")
    return next((b.get("text", "") for b in r.json().get("content", []) if b.get("type") == "text"), "")


@router.post("/harvest-check")
async def harvest_check(
    file: UploadFile = File(...),
    crop_hint: str = Form(""),
    soil: str = Form(""),
    location: str = Form(""),
):
    data = await file.read()
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "That photo is too large. Use one under 8 MB.")
    try:
        img = Image.open(io.BytesIO(data)).convert("RGB")
    except Exception:
        raise HTTPException(400, "That file is not a valid image.")

    anthropic_key = (os.getenv("ANTHROPIC_API_KEY") or "").strip()
    gemini_key = (os.getenv("GEMINI_API_KEY") or "").strip()
    if not anthropic_key and not gemini_key:
        return {"demo": True, "result": normalize(DEMO_RESULT)}

    img.thumbnail((1280, 1280))
    buf = io.BytesIO()
    img.save(buf, "JPEG", quality=85)
    b64 = base64.b64encode(buf.getvalue()).decode()

    context = "\n".join(x for x in [
        f"Today's date: {date.today().isoformat()}",
        f"The farmer says the crop is: {_s(crop_hint, 60)}" if crop_hint.strip() else None,
        f"Soil type: {_s(soil, 40)}" if soil.strip() else None,
        f"Location: {_s(location, 80)}" if location.strip() else None,
    ] if x)

    if anthropic_key:
        return _finish(await _anthropic(anthropic_key, b64, context))
    return _finish(await _gemini(gemini_key, b64, context))