import io
import os

from dotenv import load_dotenv

load_dotenv()

import joblib
import pandas as pd
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
from pydantic import BaseModel

import disease_ai
import harvest_ai
import prices

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(harvest_ai.router)
app.include_router(prices.router)

soil_model = joblib.load("model.pkl")
# Locally the plant-disease model runs on your computer. On a small free host,
# set USE_LOCAL_DISEASE_MODEL=0 and Gemini does the job instead.
disease_pipe = None
if os.getenv("USE_LOCAL_DISEASE_MODEL", "1") == "1":
    from transformers import pipeline

    disease_pipe = pipeline(
        "image-classification",
        model="linkanjarad/mobilenet_v2_1.0_224-plant-disease-identification",
        image_processor="google/mobilenet_v2_1.0_224",
    )

class Soil(BaseModel):
    N: float
    P: float
    K: float
    temperature: float
    humidity: float
    ph: float
    rainfall: float


@app.post("/recommend")
def recommend(s: Soil):
    X = pd.DataFrame([s.model_dump()])
    probs = soil_model.predict_proba(X)[0]
    top = probs.argsort()[::-1][:3]
    return {"results": [
        {"crop": str(soil_model.classes_[i]), "confidence": round(float(probs[i]) * 100, 1)}
        for i in top
    ]}


TIPS = {
    "healthy": ["The plant looks healthy. Keep watering regularly and check the leaves every week."],
    "bacterial": [
        "Remove and destroy badly infected leaves.",
        "Avoid watering from above so leaves stay dry.",
        "Rotate crops and use clean seed next season.",
    ],
    "blight": [
        "Remove and destroy infected leaves. Do not compost them.",
        "Space plants for good airflow and water at the base.",
        "Rotate crops. Ask your local agriculture office which fungicide suits your crop.",
    ],
    "rust": [
        "Remove infected leaves early.",
        "Avoid wetting the leaves and improve airflow.",
        "Ask your local agriculture office about a suitable fungicide.",
    ],
    "mildew": [
        "Improve airflow and avoid crowding plants.",
        "Water at the base, in the morning.",
        "Remove badly affected leaves.",
    ],
    "spot": [
        "Remove spotted leaves and keep fallen leaves off the soil.",
        "Water at the base, not over the leaves.",
        "Rotate crops next season.",
    ],
    "mold": [
        "Reduce humidity and improve ventilation.",
        "Remove affected leaves.",
        "Avoid overwatering.",
    ],
    "virus": [
        "There is no cure. Remove and destroy infected plants so it does not spread.",
        "Control insects such as whiteflies and aphids that carry it.",
        "Use resistant varieties next season.",
    ],
    "scab": [
        "Remove fallen leaves and fruit.",
        "Prune for airflow.",
        "Ask your local agriculture office about a suitable fungicide.",
    ],
    "rot": [
        "Remove infected fruit and plant parts.",
        "Keep the area clean and avoid water pooling.",
        "Prune for airflow.",
    ],
    "mite": [
        "Spray leaves with water to knock mites off.",
        "Check the undersides of leaves regularly.",
        "Ask your local agriculture office about a suitable treatment.",
    ],
    "general": [
        "Remove badly affected leaves and keep the area clean.",
        "Avoid overwatering and improve airflow.",
        "Show a leaf to your local agriculture office or Krishi Vigyan Kendra for a sure diagnosis.",
    ],
}


def tips_for(label):
    low = label.lower()
    if "healthy" in low:
        return TIPS["healthy"]
    for key, tips in TIPS.items():
        if key in ("healthy", "general"):
            continue
        if key in low:
            return tips
    return TIPS["general"]


def clean(label):
    return label.replace("___", " - ").replace("_", " ")


@app.post("/identify-disease")
async def identify_disease(file: UploadFile = File(...)):
    data = await file.read()
    try:
        img = Image.open(io.BytesIO(data)).convert("RGB")
    except Exception:
        raise HTTPException(status_code=400, detail="That file is not a valid image.")
    if disease_pipe is None:
        return await disease_ai.identify(img)
    preds = disease_pipe(img, top_k=3)
    return {
        "results": [{"label": clean(p["label"]), "confidence": round(p["score"] * 100, 1)} for p in preds],
        "tips": tips_for(preds[0]["label"]),
    }