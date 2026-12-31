"""Simple tests for app/ml/audio.py."""
from io import BytesIO

import numpy as np
import pytest
import soundfile as sf

from app.ml.audio import load_audio


def make_wav(seconds=1.5, volume=0.5):
    sr = 16000
    t = np.linspace(0, seconds, int(sr * seconds), endpoint=False, dtype=np.float32)
    buf = BytesIO()
    sf.write(buf, volume * np.sin(2 * np.pi * 440 * t), sr, format="WAV", subtype="PCM_16")
    return buf.getvalue()


def test_valid_audio():
    y = load_audio(make_wav())
    assert len(y) > 8000


def test_silent_audio():
    with pytest.raises(ValueError, match="silent"):
        load_audio(make_wav(volume=0.0))


def test_short_audio():
    with pytest.raises(ValueError, match="0.5 and 15"):
        load_audio(make_wav(seconds=0.2))


def test_invalid_file():
    with pytest.raises(ValueError, match="Could not read"):
        load_audio(b"not a wav")
