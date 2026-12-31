"""Simple analytics endpoints and CSV export."""
import csv
import json
from io import StringIO

from fastapi import APIRouter
from fastapi.responses import StreamingResponse

from app.config import settings
from app.db.database import get_connection, list_predictions

router = APIRouter(prefix="/api", tags=["analytics"])


@router.get("/analytics/summary")
def analytics_summary():
    """Return simple counts for the Analytics dashboard."""
    with get_connection() as conn:
        totals = conn.execute(
            """
            SELECT
                COUNT(*) AS total_predictions,
                SUM(CASE WHEN is_correct IS NOT NULL THEN 1 ELSE 0 END) AS reviewed_count,
                SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END) AS correct_count
            FROM predictions
            """
        ).fetchone()

        by_emotion = conn.execute(
            """
            SELECT predicted_emotion AS emotion, COUNT(*) AS count
            FROM predictions
            GROUP BY predicted_emotion
            ORDER BY count DESC
            """
        ).fetchall()

        by_day = conn.execute(
            """
            SELECT SUBSTR(created_at, 1, 10) AS day, COUNT(*) AS count
            FROM predictions
            GROUP BY day
            ORDER BY day ASC
            """
        ).fetchall()

        by_source = conn.execute(
            """
            SELECT source_type AS source, COUNT(*) AS count
            FROM predictions
            GROUP BY source_type
            """
        ).fetchall()

    return {
        "total_predictions": totals["total_predictions"] or 0,
        "reviewed_count": totals["reviewed_count"] or 0,
        "correct_count": totals["correct_count"] or 0,
        "by_emotion": [dict(row) for row in by_emotion],
        "by_day": [dict(row) for row in by_day],
        "by_source": [dict(row) for row in by_source],
    }


@router.get("/analytics/evaluation")
def model_evaluation():
    """Load saved reference model evaluation JSON files."""
    files = {
        "baseline": "baseline.json",
        "wavlm_fixed": "results.json",
        "wavlm_loso": "benchmark.json",
    }
    output = {}
    for key, filename in files.items():
        path = settings.artifacts_dir / filename
        if path.exists():
            output[key] = json.loads(path.read_text(encoding="utf-8"))
    return output


@router.get("/export/csv")
def export_csv():
    """Download all saved predictions as a CSV file for Excel / Power BI."""
    rows = list_predictions()
    buffer = StringIO()
    columns = [
        "id",
        "created_at",
        "filename",
        "source_type",
        "predicted_emotion",
        "actual_emotion",
        "is_correct",
        "notes",
    ]
    writer = csv.DictWriter(buffer, fieldnames=columns)
    writer.writeheader()
    writer.writerows(rows)
    buffer.seek(0)

    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=predictions.csv"},
    )
