-- Simple SQL analytics queries for predictions data.

-- 1. Total predictions and feedback accuracy
SELECT
    COUNT(*) AS total_predictions,
    SUM(CASE WHEN is_correct IS NOT NULL THEN 1 ELSE 0 END) AS reviewed_count,
    SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END) AS correct_count
FROM predictions;

-- 2. Count predictions per emotion
SELECT
    predicted_emotion,
    COUNT(*) AS total
FROM predictions
GROUP BY predicted_emotion
ORDER BY total DESC;

-- 3. Daily prediction volume
SELECT
    SUBSTR(created_at, 1, 10) AS day,
    COUNT(*) AS total
FROM predictions
GROUP BY day
ORDER BY day ASC;

-- 4. Count by input source (upload vs mic)
SELECT
    source_type,
    COUNT(*) AS total
FROM predictions
GROUP BY source_type;
