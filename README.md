# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.

## New: AI harvest check, market prices, reminders

Backend setup (in `backend/`):

1. `pip install -r requirements.txt`
2. Copy `.env.example` to `.env` and add `ANTHROPIC_API_KEY` (harvest check) and `DATA_GOV_API_KEY` (live prices, free at data.gov.in). Without keys, the pages show clearly labelled demo or sample data.
3. `uvicorn main:app --reload`

Pages: **Harvest Check** (photo, ready or not, days left, treatment options, best dry days), **Market Prices** (Agmarknet), and **My harvest reminders** inside Crop Calendar (browser alerts and an `.ics` download).
