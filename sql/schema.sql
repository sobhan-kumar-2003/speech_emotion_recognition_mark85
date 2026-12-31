-- Simple SQLite schema for storing predictions and user feedback.

CREATE TABLE IF NOT EXISTS predictions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL,
    filename TEXT NOT NULL,
    source_type TEXT NOT NULL CHECK (source_type IN ('upload', 'mic')),
    predicted_emotion TEXT NOT NULL,
    actual_emotion TEXT,
    is_correct INTEGER CHECK (is_correct IN (0, 1)),
    notes TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_predictions_emotion
    ON predictions (predicted_emotion);

CREATE INDEX IF NOT EXISTS idx_predictions_created_at
    ON predictions (created_at);
