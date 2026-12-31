"""Simple request models for the FastAPI endpoints."""
from typing import Literal, Optional

from pydantic import BaseModel, Field

Emotion = Literal["Angry", "Fearful", "Happy", "Neutral", "Sad"]


class FeedbackUpdate(BaseModel):
    actual_emotion: Optional[Emotion] = None
    notes: Optional[str] = Field(default=None, max_length=300)
