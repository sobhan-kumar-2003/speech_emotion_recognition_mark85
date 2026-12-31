# Speech Emotion Recognition — Mark 85

A **full-stack + data analytics** Speech Emotion Recognition platform built with **FastAPI**, **SQLite**, **TypeScript**, **Tailwind CSS v4**, **Chart.js**, and a frozen **WavLM Base+ (Layer 6) + Linear SVM** pipeline.

> Status: **Milestone 1 / 10 — Project Setup complete.**

## Goals

- **Full-Stack Engineering:** REST API with validation, SQLite CRUD persistence, human-in-the-loop feedback logging, live microphone recording & WAV upload, typed TypeScript + Tailwind CSS v4 frontend, automated tests.
- **Data Analytics:** Acoustic feature extraction, SQL analytics queries (aggregations, `CASE WHEN`, window functions), confusion-matrix & speaker-variance analysis, CSV export for Power BI / Excel / Tableau.
- **Applied ML:** Leakage-free five-class vocal expression classification (**Angry, Fearful, Happy, Neutral, Sad**) grounded in RAVDESS benchmarks (`57.2%` baseline MFCC → `71.7%` fixed 5-actor WavLM → `80.5%` 24-actor nested LOSO).

## Planned Architecture

- **Backend:** FastAPI + Uvicorn + Pydantic + SQLite
- **Frontend:** TypeScript + Tailwind CSS v4 + Vite + Chart.js
- **ML Pipeline:** Librosa + PyTorch / torchaudio (`WAVLM_BASE_PLUS`) + scikit-learn (`Linear SVM`)

## Prerequisites

- Python 3.13+
- Git
- Node.js LTS (v20+ or v22+) & npm — required starting Milestone 7 for TypeScript & Tailwind CSS v4

## Quick Start (Local Development)

```powershell
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```

Update `MODEL_PATH` and `WAVLM_MODEL_DIR` inside `.env` to point to your local model files (kept outside Git tracking).

## Build Milestones

- [x] **Milestone 1:** Project scaffold, `.gitignore`, `.env.example`, `requirements.txt`, config module
- [ ] **Milestone 2:** Audio preprocessing & acoustic feature extraction + unit tests
- [ ] **Milestone 3:** WavLM encoder wrapper, SVM predictor & evaluation artifacts
- [ ] **Milestone 4:** SQLite schema & CRUD repository layer
- [ ] **Milestone 5:** FastAPI inference & prediction CRUD endpoints
- [ ] **Milestone 6:** SQL analytics queries, metrics API & CSV export
- [ ] **Milestone 7:** TypeScript + Tailwind CSS v4 setup (Vite) & Analyze Studio UI
- [ ] **Milestone 8:** Searchable prediction history with typed CRUD feedback UI
- [ ] **Milestone 9:** Data Analytics Dashboard & Model Evaluation Lab charts
- [ ] **Milestone 10:** EDA script, full test pass, final README & resume highlights
