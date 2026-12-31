"""Lightweight audio loader using soundfile + scipy + numpy (low RAM for Render Free)."""
from io import BytesIO
from math import gcd

import numpy as np
import soundfile as sf
from scipy.signal import resample_poly

SAMPLE_RATE = 16000


def _trim_silence(y, top_db=35):
    """Trim quiet edges using a simple NumPy energy check."""
    peak = float(np.max(np.abs(y)))
    threshold = peak * (10 ** (-top_db / 20))
    active = np.where(np.abs(y) > threshold)[0]
    if active.size == 0:
        return np.array([], dtype=np.float32)
    return y[active[0] : active[-1] + 1]


def load_audio(wav_bytes):
    """Check the WAV file and return clean 16 kHz mono audio."""
    try:
        with sf.SoundFile(BytesIO(wav_bytes)) as f:
            if f.format not in ("WAV", "WAVEX") or f.channels > 2:
                raise ValueError("Please upload a mono or stereo WAV file.")
            duration = f.frames / f.samplerate
            if not 0.5 <= duration <= 15.0:
                raise ValueError("Audio must be between 0.5 and 15 seconds.")
            samples = f.read(dtype="float32", always_2d=True).mean(axis=1)
            orig_sr = f.samplerate
    except ValueError:
        raise
    except Exception as exc:
        raise ValueError("Could not read this WAV file.") from exc

    if orig_sr != SAMPLE_RATE:
        g = gcd(orig_sr, SAMPLE_RATE)
        y = resample_poly(samples, SAMPLE_RATE // g, orig_sr // g).astype(np.float32)
    else:
        y = samples.astype(np.float32)

    peak = float(np.max(np.abs(y)))
    if not np.isfinite(peak) or peak < 0.001:
        raise ValueError("Audio is silent or too quiet.")

    y = _trim_silence(y, top_db=35)
    if len(y) < SAMPLE_RATE // 2:
        raise ValueError("Audio is too short after trimming silence.")

    return y.astype(np.float32)
