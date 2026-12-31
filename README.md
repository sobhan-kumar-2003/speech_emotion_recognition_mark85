# Speech Emotion Recognition — Mark 85

A simple, clean **full-stack + data analytics** web app that predicts vocal emotion (**Angry, Fearful, Happy, Neutral, Sad**) from short WAV recordings, saves predictions to SQLite with user feedback, and visualizes analytics and model results.

> Status: **Milestone 10 / 10 — Complete.**

## Features

- **Analyze:** Upload a `.wav` file (0.5–15s), predict its emotion with a frozen **WavLM Base+ (Layer 6) + Linear SVM**, and save Right/Wrong feedback.
- **History (CRUD):** Search and filter saved predictions, fix the actual emotion inline, delete rows, and **Export CSV** for Excel / Power BI.
- **Analytics:** Live SQLite KPI cards, emotion count bar chart, model comparison chart, and confusion matrix table built with **Chart.js**.
- **SQL Analytics:** Ready-to-run queries in [`sql/analytics_queries.sql`](sql/analytics_queries.sql).

## Tech Stack

| Layer | Tools |
| :--- | :--- |
| Backend API | FastAPI, Uvicorn, Pydantic |
| Database | SQLite (`sqlite3`) |
| ML Pipeline | Librosa, PyTorch / torchaudio (`WAVLM_BASE_PLUS`), scikit-learn (`Linear SVM`) |
| Frontend | TypeScript, Tailwind CSS v4, Vite, Chart.js |
| Testing | pytest, FastAPI `TestClient` |

## Folder Structure

```text
speech_emotion_recognition_mark85/
├── app/
│   ├── config.py          # Environment settings
│   ├── schemas.py         # Pydantic request model
│   ├── main.py            # FastAPI analyze & CRUD endpoints
│   ├── analytics.py       # SQL analytics endpoints & CSV export
│   ├── db/database.py     # SQLite CRUD functions
│   └── ml/
│       ├── audio.py       # Simple WAV loader & checks
│       └── model.py       # Frozen WavLM + Linear SVM predictor
├── artifacts/             # Saved RAVDESS evaluation JSON files
├── frontend/              # Vite + TypeScript + Tailwind CSS v4 app
│   └── src/
│       ├── api.ts         # Typed fetch helpers
│       ├── types.ts       # Shared TypeScript types
│       ├── main.ts        # Tabs & app shell
│       └── views/         # analyze.ts, history.ts, analytics.ts
├── sql/
│   ├── schema.sql         # SQLite table schema
│   └── analytics_queries.sql
├── tests/                 # Unit & API tests
├── .env.example
└── requirements.txt
```

## API Endpoints

| Method | Path | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Check if server is running |
| `POST` | `/api/analyze` | Upload WAV, predict emotion, save to SQLite |
| `GET` | `/api/predictions` | List predictions (supports `emotion` and `search`) |
| `GET` | `/api/predictions/{id}` | Get one prediction |
| `PATCH` | `/api/predictions/{id}` | Update `actual_emotion` / `notes` feedback |
| `DELETE` | `/api/predictions/{id}` | Delete a prediction |
| `GET` | `/api/analytics/summary` | Live SQLite counts for dashboard |
| `GET` | `/api/analytics/evaluation` | Saved RAVDESS evaluation metrics |
| `GET` | `/api/export/csv` | Download predictions as `predictions.csv` |

## Reference Model Results (RAVDESS, 5 Emotions)

| Experiment | Accuracy | Macro F1 |
| :--- | :---: | :---: |
| MFCC + RBF SVM Baseline (5-actor test) | 57.2% | 0.571 |
| WavLM Base+ (L6) + Linear SVM (5-actor test) | 71.7% | 0.702 |
| WavLM Base+ (L6) + Linear SVM (24-actor nested LOSO CV) | 80.5% | 0.800 |

## How to Run Locally

### 1. Backend (Terminal 1)
```powershell
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
# Edit .env so MODEL_PATH and WAVLM_MODEL_DIR point to your local model files
python -m uvicorn app.main:app --reload
```
Backend runs at `http://127.0.0.1:8000` (API docs at `http://127.0.0.1:8000/docs`).

### 2. Frontend (Terminal 2)
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

### 3. Run Tests
```powershell
pytest
```

## Build Milestones

- [x] **Milestone 1:** Project scaffold, `.gitignore`, `.env.example`, `requirements.txt`, config module
- [x] **Milestone 2:** Simple audio preprocessing + unit tests
- [x] **Milestone 3:** WavLM encoder wrapper, SVM predictor & evaluation artifacts
- [x] **Milestone 4:** SQLite schema & CRUD repository layer
- [x] **Milestone 5:** FastAPI inference & prediction CRUD endpoints
- [x] **Milestone 6:** SQL analytics queries, metrics API & CSV export
- [x] **Milestone 7:** TypeScript + Tailwind CSS v4 setup (Vite) & Analyze UI
- [x] **Milestone 8:** Searchable prediction history with typed CRUD feedback UI
- [x] **Milestone 9:** Data Analytics Dashboard & Model Evaluation charts
- [x] **Milestone 10:** Final documentation & resume highlights

## Resume Bullets

- Built a full-stack **Speech Emotion Recognition** web app using **FastAPI, SQLite, TypeScript, Tailwind CSS v4, and Chart.js** with WAV upload, CRUD prediction history, inline feedback correction, and CSV export.
- Integrated a frozen **WavLM Base+ (Layer 6) + Linear SVM** classifier grounded in speaker-independent RAVDESS evaluation (57.2% MFCC baseline to 71.7% fixed-actor test and 80.5% 24-actor nested LOSO accuracy).
- Designed normalized **SQLite** storage and analytical **SQL** queries (`COUNT`, `GROUP BY`, `CASE WHEN`) to track emotion distribution, daily volume, and user-verified prediction accuracy.

## License / Notes

Large model weights (`*.pth`, `*.joblib`), local databases (`*.db`), and raw audio files are intentionally excluded via `.gitignore`.
