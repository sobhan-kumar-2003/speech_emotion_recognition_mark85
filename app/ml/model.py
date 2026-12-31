"""Fast, lightweight ONNX emotion classifier (runs smoothly on Render Free)."""
import os
import urllib.request
from functools import lru_cache
from pathlib import Path

import numpy as np

from app.config import BASE_DIR

# Model exported from superb/wav2vec2-base-superb-er (quantized INT8 ONNX)
DEFAULT_MODEL_URL = (
    "https://github.com/sobhan-kumar-2003/speech_emotion_recognition_mark85"
    "/releases/download/v1.0/model_int8.onnx"
)
MODEL_PATH = BASE_DIR / "data" / "model_int8.onnx"

# Exact id2label order from superb/wav2vec2-base-superb-er
LABELS = ["Neutral", "Happy", "Angry", "Sad"]


def _ensure_model_file() -> Path:
    """Download model_int8.onnx once if not already present locally."""
    if MODEL_PATH.exists():
        return MODEL_PATH
    url = os.getenv("ONNX_MODEL_URL", DEFAULT_MODEL_URL).strip()
    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    urllib.request.urlretrieve(url, MODEL_PATH)
    return MODEL_PATH


@lru_cache(maxsize=1)
def get_session():
    """Load the ONNX model once and reuse it across requests."""
    import onnxruntime as ort

    path = _ensure_model_file()
    return ort.InferenceSession(str(path), providers=["CPUExecutionProvider"])


def predict_emotion(y):
    """Predict one emotion label: Angry, Happy, Neutral, or Sad."""
    audio_input = np.asarray(y, dtype=np.float32)[None, :]
    logits = get_session().run(None, {"input_values": audio_input})[0][0]
    return LABELS[int(np.argmax(logits))]
