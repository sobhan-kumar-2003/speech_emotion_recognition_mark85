"""Simple WavLM feature extractor and emotion predictor."""
from functools import lru_cache

import joblib

from app.config import settings


@lru_cache(maxsize=1)
def get_encoder():
    """Load the pretrained WavLM model once and reuse it."""
    import torch
    from torchaudio.pipelines import WAVLM_BASE_PLUS

    return WAVLM_BASE_PLUS.get_model(
        dl_kwargs={"model_dir": str(settings.wavlm_model_dir), "weights_only": True}
    ).eval()


@lru_cache(maxsize=1)
def get_classifier():
    """Load the trained Linear SVM classifier once and reuse it."""
    return joblib.load(settings.model_path)


def extract_features(y):
    """Turn 16 kHz audio into 1,536 numbers using WavLM layer 6 (mean + std)."""
    import torch

    with torch.inference_mode():
        layers, _ = get_encoder().extract_features(torch.from_numpy(y)[None])
        layer6 = layers[5].squeeze(0)
        return torch.cat([layer6.mean(0), layer6.std(0)], dim=0).numpy()


def predict_emotion(y):
    """Predict one emotion label: Angry, Fearful, Happy, Neutral, or Sad."""
    features = extract_features(y)
    prediction = get_classifier().predict([features])[0]
    return str(prediction)
