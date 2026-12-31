"""Main FastAPI app for Speech Emotion Recognition Mark 85."""
import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from app.analytics import router as analytics_router
from app.config import settings
from app.db.database import (
    create_prediction,
    delete_prediction,
    get_prediction,
    init_db,
    list_predictions,
    update_prediction,
)
from app.ml.audio import load_audio
from app.ml.model import predict_emotion
from app.schemas import FeedbackUpdate


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(title=settings.app_name, lifespan=lifespan)

# Allow local Vite dev server + deployed Vercel frontend
origins = ["http://localhost:5173", "http://127.0.0.1:5173"]
frontend_url = os.getenv("FRONTEND_URL", "").strip().rstrip("/")
if frontend_url:
    origins.append(frontend_url)

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analytics_router)


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.post("/api/analyze")
async def analyze(
    file: UploadFile = File(...),
    source_type: str = Form("upload"),
):
    if source_type not in ("upload", "mic"):
        raise HTTPException(400, "source_type must be 'upload' or 'mic'.")

    wav_bytes = await file.read()
    if len(wav_bytes) > settings.max_upload_bytes:
        raise HTTPException(413, f"File is larger than {settings.max_upload_mb} MB.")

    try:
        audio = load_audio(wav_bytes)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc

    emotion = predict_emotion(audio)
    filename = Path(file.filename or "recording.wav").name
    return create_prediction(filename, source_type, emotion)


@app.get("/api/predictions")
def get_all_predictions(emotion: str | None = None, search: str | None = None):
    return list_predictions(emotion=emotion, search=search)


@app.get("/api/predictions/{prediction_id}")
def get_one_prediction(prediction_id: int):
    row = get_prediction(prediction_id)
    if not row:
        raise HTTPException(404, "Prediction not found.")
    return row


@app.patch("/api/predictions/{prediction_id}")
def edit_prediction(prediction_id: int, body: FeedbackUpdate):
    row = update_prediction(
        prediction_id,
        actual_emotion=body.actual_emotion,
        notes=body.notes,
    )
    if not row:
        raise HTTPException(404, "Prediction not found.")
    return row


@app.delete("/api/predictions/{prediction_id}")
def remove_prediction(prediction_id: int):
    if not delete_prediction(prediction_id):
        raise HTTPException(404, "Prediction not found.")
    return {"deleted": True}
