"""Plant disease check through Gemini. Used on the deployed site, where the local
torch model is too big for a free host. Same response shape as the local model."""
import base64
import io
import json
import os

import httpx
from fastapi import HTTPException

GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
GEMINI_URL = os.getenv("GEMINI_BASE_URL", "https://generativelanguage.googleapis.com") + "/v1beta/models/"

PROMPT = """You help small farmers in India. Look at this plant leaf or crop photo and name the most likely disease or problem, or "Healthy" if it looks healthy. Use only what is visible and never invent details. If it is not a plant, use the label "Not a plant".
Reply with JSON only: {"results":[{"label":"Crop - Disease","confidence":0-100}],"tips":["3 short practical treatment tips, non-chemical first, and tell the farmer to ask a local agriculture office before using any chemical"]}
Give up to 3 results, most likely first."""


async def identify(img):
    key = (os.getenv("GEMINI_API_KEY") or "").strip()
    if not key:
        raise HTTPException(503, "The disease check isn't set up on this server yet.")
    img.thumbnail((1280, 1280))
    buf = io.BytesIO()
    img.save(buf, "JPEG", quality=85)
    body = {
        "contents": [{"role": "user", "parts": [
            {"inlineData": {"mimeType": "image/jpeg", "data": base64.b64encode(buf.getvalue()).decode()}},
            {"text": PROMPT},
        ]}],
        "generationConfig": {"maxOutputTokens": 800, "responseMimeType": "application/json"},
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
        raise HTTPException(502, f"The AI service returned an error ({r.status_code}).")
    try:
        text = r.json()["candidates"][0]["content"]["parts"][0]["text"]
        data = json.loads(text[text.find("{"):text.rfind("}") + 1])
    except (KeyError, IndexError, ValueError):
        raise HTTPException(502, "The AI reply couldn't be read. Try another photo.")

    results = []
    for x in (data.get("results") or [])[:3]:
        if isinstance(x, dict) and isinstance(x.get("label"), str) and x["label"].strip():
            try:
                conf = max(0.0, min(100.0, float(x.get("confidence", 0))))
            except (TypeError, ValueError):
                conf = 0.0
            results.append({"label": x["label"].strip()[:80], "confidence": round(conf, 1)})
    tips = [t.strip()[:300] for t in (data.get("tips") or [])[:5] if isinstance(t, str) and t.strip()]
    if not results:
        raise HTTPException(502, "Couldn't identify anything from that photo. Try a clearer one.")
    return {"results": results, "tips": tips or ["Ask your local agriculture office or Krishi Vigyan Kendra for a sure diagnosis."]}
