"""Simple tests for SQLite CRUD helpers in app/db/database.py."""
from app.db.database import (
    create_prediction,
    delete_prediction,
    get_prediction,
    init_db,
    list_predictions,
    update_prediction,
)


def test_create_and_list(tmp_path):
    db = tmp_path / "test.db"
    init_db(db)

    row = create_prediction("clip1.wav", "upload", "Happy", db_path=db)
    assert row["predicted_emotion"] == "Happy"
    assert row["is_correct"] is None

    rows = list_predictions(emotion="Happy", db_path=db)
    assert len(rows) == 1


def test_update_sets_feedback_flag(tmp_path):
    db = tmp_path / "test.db"
    init_db(db)

    row = create_prediction("clip2.wav", "mic", "Neutral", db_path=db)
    updated = update_prediction(row["id"], actual_emotion="Sad", notes="sounds sad", db_path=db)

    assert updated["actual_emotion"] == "Sad"
    assert updated["is_correct"] == 0
    assert updated["notes"] == "sounds sad"


def test_delete_prediction(tmp_path):
    db = tmp_path / "test.db"
    init_db(db)

    row = create_prediction("clip3.wav", "upload", "Angry", db_path=db)
    assert delete_prediction(row["id"], db_path=db) is True
    assert get_prediction(row["id"], db_path=db) is None
