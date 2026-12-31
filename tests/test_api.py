"""Simple API tests using FastAPI TestClient."""
from io import BytesIO

import numpy as np
import soundfile as sf
from fastapi.testclient import TestClient

from app import config, main
from app.db import database
from app.db.database import init_db


def make_wav():
    sr = 16000
    t = np.linspace(0, 1.0, sr, endpoint=False, dtype=np.float32)
    buf = BytesIO()
    sf.write(buf, 0.5 * np.sin(2 * np.pi * 440 * t), sr, format="WAV", subtype="PCM_16")
    return buf.getvalue()


def setup_test_app(tmp_path, monkeypatch):
    db = tmp_path / "api_test.db"
    new_settings = config.Settings(database_path=db)
    monkeypatch.setattr(config, "settings", new_settings)
    monkeypatch.setattr(database, "settings", new_settings)
    monkeypatch.setattr(main, "settings", new_settings)
    monkeypatch.setattr(main, "predict_emotion", lambda audio: "Happy")
    init_db(db)
    return TestClient(main.app)


def test_health(tmp_path, monkeypatch):
    client = setup_test_app(tmp_path, monkeypatch)
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


def test_analyze_and_crud(tmp_path, monkeypatch):
    client = setup_test_app(tmp_path, monkeypatch)

    # Create (analyze)
    res = client.post(
        "/api/analyze",
        files={"file": ("sample.wav", make_wav(), "audio/wav")},
        data={"source_type": "upload"},
    )
    assert res.status_code == 200
    item = res.json()
    assert item["predicted_emotion"] == "Happy"

    # Read
    assert len(client.get("/api/predictions").json()) == 1

    # Update feedback
    res = client.patch(
        f"/api/predictions/{item['id']}",
        json={"actual_emotion": "Sad", "notes": "tested"},
    )
    assert res.status_code == 200
    assert res.json()["is_correct"] == 0

    # Delete
    res = client.delete(f"/api/predictions/{item['id']}")
    assert res.status_code == 200
    assert client.get(f"/api/predictions/{item['id']}").status_code == 404
