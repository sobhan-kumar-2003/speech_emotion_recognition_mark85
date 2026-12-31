"""Application configuration loaded from environment variables."""
from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


def _resolve_path(raw: str, default: Path) -> Path:
    if not raw:
        return default
    path = Path(raw)
    return path if path.is_absolute() else (BASE_DIR / path)


@dataclass(frozen=True)
class Settings:
    app_name: str = os.getenv("APP_NAME", "Speech Emotion Recognition Mark 85")
    app_env: str = os.getenv("APP_ENV", "development")
    app_host: str = os.getenv("APP_HOST", "127.0.0.1")
    app_port: int = int(os.getenv("APP_PORT", "8000"))

    database_path: Path = _resolve_path(
        os.getenv("DATABASE_PATH", ""), BASE_DIR / "data" / "ser_mark85.db"
    )
    artifacts_dir: Path = _resolve_path(
        os.getenv("ARTIFACTS_DIR", ""), BASE_DIR / "artifacts"
    )
    model_path: Path = _resolve_path(
        os.getenv("MODEL_PATH", ""), BASE_DIR / "models" / "model.joblib"
    )
    wavlm_model_dir: Path = _resolve_path(
        os.getenv("WAVLM_MODEL_DIR", ""), BASE_DIR / "data"
    )
    model_version: str = os.getenv("MODEL_VERSION", "wavlm-base-plus-l6-linearsvm-v1")

    max_upload_mb: int = int(os.getenv("MAX_UPLOAD_MB", "8"))
    min_duration_sec: float = float(os.getenv("MIN_DURATION_SEC", "0.5"))
    max_duration_sec: float = float(os.getenv("MAX_DURATION_SEC", "15.0"))
    target_sample_rate: int = int(os.getenv("TARGET_SAMPLE_RATE", "16000"))

    @property
    def max_upload_bytes(self) -> int:
        return self.max_upload_mb * 1024 * 1024


settings = Settings()
