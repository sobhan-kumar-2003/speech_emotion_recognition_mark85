"""Pretrained Hugging Face emotion classifier (IEMOCAP natural speech)."""
from functools import lru_cache

MODEL_NAME = "superb/wav2vec2-base-superb-er"

LABEL_MAP = {
    "ang": "Angry",
    "hap": "Happy",
    "neu": "Neutral",
    "sad": "Sad",
}


@lru_cache(maxsize=1)
def get_pipeline():
    """Load the Hugging Face audio emotion model once and reuse it."""
    from transformers import pipeline

    return pipeline("audio-classification", model=MODEL_NAME)


def predict_emotion(y):
    """Predict one emotion label: Angry, Happy, Neutral, or Sad."""
    results = get_pipeline()(y, top_k=1)
    raw_label = results[0]["label"].lower()
    return LABEL_MAP.get(raw_label, "Neutral")
