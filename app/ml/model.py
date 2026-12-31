"""Emotion classifier: uses Hugging Face API when HF_TOKEN is set, else local model."""
import os
from functools import lru_cache
from io import BytesIO

import soundfile as sf

MODEL_NAME = "superb/wav2vec2-base-superb-er"

LABEL_MAP = {
    "ang": "Angry",
    "hap": "Happy",
    "neu": "Neutral",
    "sad": "Sad",
}


@lru_cache(maxsize=1)
def get_pipeline():
    """Load the local Hugging Face model once (used when running on your laptop)."""
    from transformers import pipeline

    return pipeline("audio-classification", model=MODEL_NAME)


def _predict_via_hf_api(y, token):
    """Send 16 kHz WAV bytes to the free Hugging Face Inference API (low RAM)."""
    from huggingface_hub import InferenceClient

    buf = BytesIO()
    sf.write(buf, y, 16000, format="WAV", subtype="PCM_16")
    client = InferenceClient(token=token)
    results = client.audio_classification(buf.getvalue(), model=MODEL_NAME, top_k=1)
    raw_label = results[0].label.lower()
    return LABEL_MAP.get(raw_label, "Neutral")


def predict_emotion(y):
    """Predict one emotion label: Angry, Happy, Neutral, or Sad."""
    token = os.getenv("HF_TOKEN", "").strip()
    if token:
        return _predict_via_hf_api(y, token)

    results = get_pipeline()(y, top_k=1)
    raw_label = results[0]["label"].lower()
    return LABEL_MAP.get(raw_label, "Neutral")
