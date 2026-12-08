# Crop AI

A web app that helps small farmers decide what to grow, spot crop diseases, check whether a crop is ready to harvest, follow market prices and remember harvest dates.

**Live demo:** https://crop-ai-iota.vercel.app

> The backend runs on a free host that sleeps when idle, so the first request after a pause can take up to a minute. Open the site and wait once, and it will respond normally after that.

## Features

| Page | What it does |
|---|---|
| **Weather** | Search a city for a 7-day forecast, with alerts for extreme heat, frost risk and heavy rain, plus a simple irrigation tip. |
| **Soil Advisor** | Enter N, P, K, temperature, humidity, pH and rainfall. A trained model suggests the 3 best crops with confidence. |
| **Identifier** | Upload a leaf photo to get the 3 most likely diseases and treatment tips. |
| **Harvest Check** | Upload a crop photo. A vision AI says if it is ready to harvest, estimates the days left, lists visible problems and treatment options, and suggests the best dry days from the forecast. One click adds the date to reminders. |
| **Harvest Predictor** | Pick a crop and a sowing date to estimate the first harvest window. |
| **Crop Library** | Search and filter 22 crops by season, with sowing and harvest months, water, temperature and soil needs. |
| **Crop Calendar** | See what to sow and harvest each month. It also holds **My harvest reminders**: browser alerts, plus a `.ics` download for a phone calendar. |
| **Market Prices** | Live mandi prices by state and crop from the government's Agmarknet data. |
| **Profit Calculator** | Compare costs and earnings. |

The navigation can switch to Hindi. Currently only the menu and home page labels are translated.

## How the AI parts work

Being clear about what is trained, what is pretrained and what is an API:

- **Soil Advisor: trained by me.** A scikit-learn Random Forest trained on a public crop-recommendation dataset (`backend/Crop_recommendation.csv`, 2,200 rows, 22 crops). Training code is in `backend/train.py`. On a held-out 20% test split it scores about 99%. The data is clean and well separated, so treat real-world results as guidance.
- **Identifier: pretrained model.** Locally it runs the Hugging Face model `linkanjarad/mobilenet_v2_1.0_224-plant-disease-identification`. I did not train it. The treatment tips are written rules in `backend/main.py`, not AI output.
- **Identifier on the hosted site: Gemini.** Free hosts cannot run PyTorch, so the deployed version asks Gemini to identify the disease instead. It returns the same format as the local model.
- **Harvest Check: vision AI through an API.** The photo goes to Gemini with a strict prompt: describe only what is visible, say "unclear" when unsure, suggest non-chemical options first, and remind the farmer to follow the product label. The reply is cleaned in code (`backend/harvest_ai.py`) before it is shown. The best-harvest-day logic is my own: a day counts as good when the rain chance is 30% or less and the rain is under 2 mm.
- **Everything else is ordinary code:** the weather alerts, irrigation tip, harvest predictor, calendar and reminders use fixed rules and static crop data.

AI results are estimates, not guarantees. Pesticide suggestions are advisory, and the app tells users to ask their local agriculture office before using any chemical.

## Tech stack

- **Frontend:** React 19, Vite, Tailwind CSS 4, React Router
- **Backend:** Python, FastAPI, scikit-learn, pandas, joblib, Pillow, httpx
- **Local disease model:** Hugging Face Transformers with PyTorch
- **Data and services:** Open-Meteo (weather and city search), data.gov.in Agmarknet (prices), Google Gemini (vision AI)
- **Hosting:** Vercel (frontend), Render free tier (backend)

## Run it locally

You need Node.js and Python 3.13.

**1. Backend**

```
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn main:app --reload
```

On Mac or Linux, use `source venv/bin/activate` and `cp .env.example .env`.

Open `backend/.env` and add your keys:

```
ANTHROPIC_API_KEY=
GEMINI_API_KEY=your-gemini-key
DATA_GOV_API_KEY=your-data-gov-in-key
GEMINI_MODEL=gemini-3.5-flash-lite
```

- `GEMINI_API_KEY` is free from Google AI Studio. Leave `ANTHROPIC_API_KEY` empty to use Gemini, or fill it to use Claude instead.
- `DATA_GOV_API_KEY` is free from data.gov.in.
- Without keys the app still runs. Harvest Check shows a clearly labelled demo result and Market Prices shows labelled sample data.
- The first start is slow while the plant-disease model loads.

**2. Frontend** (in a second terminal, from the project root)

```
npm install
npm run dev
```

Open http://localhost:5173. The frontend talks to `http://127.0.0.1:8000` unless `VITE_API_URL` is set.

## Deployment

- **Backend (Render, free):** root directory `backend`, build command `pip install -r requirements-deploy.txt`, start command `uvicorn main:app --host 0.0.0.0 --port $PORT`. Environment variables: `USE_LOCAL_DISEASE_MODEL=0`, `GEMINI_API_KEY`, `DATA_GOV_API_KEY`, `GEMINI_MODEL`, `PYTHON_VERSION`, and `ALLOWED_ORIGINS` set to the frontend address.
- **Frontend (Vercel):** import the repo as a Vite app and set `VITE_API_URL` to the backend address. `vercel.json` makes page links work on refresh.
- `requirements-deploy.txt` pins the scikit-learn, pandas, numpy and joblib versions so `model.pkl` loads on the host. It leaves out PyTorch because it is too large for a free host.

## Project structure

```
src/
  pages/         one file per page
  data/crops.js  crop guide data used by Library, Calendar and Predictor
  data/events.js reminder storage and .ics export
backend/
  main.py        API: soil recommendation and disease identification
  harvest_ai.py  AI harvest check
  prices.py      market prices
  disease_ai.py  Gemini disease check for the hosted site
  train.py       trains the soil model
```

## Limitations

- Crop data (sowing months, days to harvest, water, soil) is a general guide in a North India style. It varies by region and variety, so confirm with a local agriculture office.
- Market data covers only recently reported mandi prices. When the government server is slow, the app shows clearly labelled sample data.
- Photo checks depend on photo quality and give estimates. The free AI service has rate limits.
- Reminders are stored in the browser on one device. The `.ics` export moves them to a phone calendar.
- The soil model recommends from 22 crops and knows nothing about location, season or price.

## Data sources

- [Open-Meteo](https://open-meteo.com/) for weather and geocoding
- [data.gov.in](https://data.gov.in/) Agmarknet daily mandi prices
- Hugging Face plant-disease model `linkanjarad/mobilenet_v2_1.0_224-plant-disease-identification`
- Public crop-recommendation dataset for the soil model

Built by Michelle Bachan ([CodeByMixxie](https://github.com/CodeByMixxie)).