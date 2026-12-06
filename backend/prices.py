"""Live mandi prices from data.gov.in (Agmarknet). Key: DATA_GOV_API_KEY.

Their filtered search is slow, so we download the latest records without filters,
keep them in memory for 30 minutes, and filter them here.
"""
import os
import time

import httpx
from fastapi import APIRouter

router = APIRouter()

BASE = os.getenv("DATA_GOV_BASE", "https://api.data.gov.in")
URL = BASE + "/resource/9ef84268-d588-465a-a308-a864a43d0070"
PAGE = 1000
MAX_PAGES = 12
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
    "Accept": "application/json",
}

SAMPLE = [
    ("Wheat", "Uttar Pradesh", "Gautam Buddha Nagar", "Dadri", 2250, 2400, 2325),
    ("Wheat", "Uttar Pradesh", "Meerut", "Meerut", 2230, 2380, 2300),
    ("Rice", "Uttar Pradesh", "Lucknow", "Lucknow", 2800, 3200, 3000),
    ("Tomato", "Uttar Pradesh", "Gautam Buddha Nagar", "Dadri", 1800, 2600, 2200),
    ("Tomato", "Uttar Pradesh", "Agra", "Agra", 1600, 2400, 2000),
    ("Potato", "Uttar Pradesh", "Agra", "Agra", 900, 1300, 1100),
    ("Onion", "Maharashtra", "Pune", "Pune", 1500, 2300, 1900),
    ("Maize", "Madhya Pradesh", "Indore", "Indore", 1900, 2200, 2050),
]
SAMPLE = [dict(commodity=c, state=s, district=d, market=m, date="sample", min=a, max=b, modal=c2)
          for c, s, d, m, a, b, c2 in SAMPLE]

_cache = {"time": 0, "rows": []}


def _field(rec, name):
    for k, v in rec.items():
        if k.lower().replace("_x0020_", "_").replace(" ", "_") == name:
            return v
    return None


def _num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return 0


def _norm(rec):
    return {
        "commodity": str(_field(rec, "commodity") or ""),
        "state": str(_field(rec, "state") or ""),
        "district": str(_field(rec, "district") or ""),
        "market": str(_field(rec, "market") or ""),
        "date": str(_field(rec, "arrival_date") or ""),
        "min": _num(_field(rec, "min_price")),
        "max": _num(_field(rec, "max_price")),
        "modal": _num(_field(rec, "modal_price")),
    }


async def _download(key):
    """Fetch the latest records page by page. Keeps whatever arrived if a page fails."""
    rows = []
    async with httpx.AsyncClient(timeout=httpx.Timeout(40, connect=10), headers=HEADERS) as client:
        for page in range(MAX_PAGES):
            try:
                r = await client.get(URL, params={
                    "api-key": key, "format": "json", "limit": PAGE, "offset": page * PAGE})
                r.raise_for_status()
                batch = r.json().get("records", [])
            except (httpx.HTTPError, ValueError) as e:
                print("PRICE ERROR on page", page, ":", repr(e))
                break
            rows += [_norm(x) for x in batch]
            if len(batch) < PAGE:
                break
    return rows


def _filter(rows, state, commodity):
    s, c = state.lower(), commodity.lower()
    return [r for r in rows
            if (not s or r["state"].lower() == s) and (not c or c in r["commodity"].lower())]


@router.get("/prices")
async def prices(state: str = "", commodity: str = ""):
    state, commodity = state.strip(), commodity.strip()
    key = os.getenv("DATA_GOV_API_KEY")

    if not key:
        return {"sample": True, "records": _filter(SAMPLE, state, commodity)}

    fresh = _cache["rows"] and time.time() - _cache["time"] < 1800
    if not fresh:
        rows = await _download(key)
        if rows:
            _cache["rows"], _cache["time"] = rows, time.time()
    rows = _cache["rows"]

    if not rows:
        return {"sample": True, "records": _filter(SAMPLE, state, commodity),
                "note": "The government price server isn't responding right now, so this is sample data, not live. Try again in a minute."}
    return {"sample": False, "records": _filter(rows, state, commodity)[:150]}