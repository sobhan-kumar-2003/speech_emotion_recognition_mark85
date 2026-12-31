"""Simple audio loader for WAV files."""
from io import BytesIO

import librosa
import numpy as np
import soundfile as sf

SAMPLE_RATE = 16000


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
        y = librosa.resample(samples, orig_sr=orig_sr, target_sr=SAMPLE_RATE)
    else:
        y = samples

    peak = float(np.max(np.abs(y)))
    if not np.isfinite(peak) or peak < 0.001:
        raise ValueError("Audio is silent or too quiet.")

    y, _ = librosa.effects.trim(y / peak, top_db=35)
    if len(y) < SAMPLE_RATE // 2:
        raise ValueError("Audio is too short after trimming silence.")

    return y.astype(np.float32)
