"""Simple SQLite CRUD functions for emotion predictions."""
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path

from app.config import BASE_DIR, settings

SCHEMA_PATH = BASE_DIR / "sql" / "schema.sql"


@contextmanager
def get_connection(db_path=None):
    """Open a SQLite connection, commit on success, and always close it."""
    path = Path(db_path or settings.database_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db(db_path=None):
    """Create the predictions table if it does not exist yet."""
    schema_sql = SCHEMA_PATH.read_text(encoding="utf-8")
    with get_connection(db_path) as conn:
        conn.executescript(schema_sql)


def create_prediction(filename, source_type, predicted_emotion, db_path=None):
    """Insert a new prediction and return the saved row."""
    created_at = datetime.now(timezone.utc).isoformat(timespec="seconds")
    with get_connection(db_path) as conn:
        cursor = conn.execute(
            """
            INSERT INTO predictions (created_at, filename, source_type, predicted_emotion)
            VALUES (?, ?, ?, ?)
            """,
            (created_at, filename, source_type, predicted_emotion),
        )
        row = conn.execute(
            "SELECT * FROM predictions WHERE id = ?", (cursor.lastrowid,)
        ).fetchone()
    return dict(row)


def list_predictions(emotion=None, search=None, db_path=None):
    """Return saved predictions, newest first, with optional filters."""
    query = "SELECT * FROM predictions WHERE 1=1"
    params = []

    if emotion:
        query += " AND predicted_emotion = ?"
        params.append(emotion)
    if search:
        query += " AND (filename LIKE ? OR notes LIKE ?)"
        pattern = f"%{search}%"
        params.extend([pattern, pattern])

    query += " ORDER BY id DESC"

    with get_connection(db_path) as conn:
        rows = conn.execute(query, params).fetchall()
    return [dict(row) for row in rows]


def get_prediction(prediction_id, db_path=None):
    """Return one prediction by id, or None if not found."""
    with get_connection(db_path) as conn:
        row = conn.execute(
            "SELECT * FROM predictions WHERE id = ?", (prediction_id,)
        ).fetchone()
    return dict(row) if row else None


def update_prediction(prediction_id, actual_emotion=None, notes=None, db_path=None):
    """Update user feedback (actual emotion) and/or notes for one row."""
    current = get_prediction(prediction_id, db_path=db_path)
    if not current:
        return None

    new_actual = actual_emotion if actual_emotion is not None else current["actual_emotion"]
    new_notes = notes if notes is not None else current["notes"]

    # Automatically mark right (1) or wrong (0) when user gives actual emotion
    is_correct = None
    if new_actual:
        is_correct = 1 if new_actual == current["predicted_emotion"] else 0

    with get_connection(db_path) as conn:
        conn.execute(
            """
            UPDATE predictions
            SET actual_emotion = ?, is_correct = ?, notes = ?
            WHERE id = ?
            """,
            (new_actual, is_correct, new_notes, prediction_id),
        )
        row = conn.execute(
            "SELECT * FROM predictions WHERE id = ?", (prediction_id,)
        ).fetchone()
    return dict(row)


def delete_prediction(prediction_id, db_path=None):
    """Delete one prediction by id. Returns True if a row was removed."""
    with get_connection(db_path) as conn:
        cursor = conn.execute(
            "DELETE FROM predictions WHERE id = ?", (prediction_id,)
        )
    return cursor.rowcount > 0
