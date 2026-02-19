from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, Dict
import structlog

from app.services.emotion_analyzer import EmotionAnalyzer

router = APIRouter()
logger = structlog.get_logger()
analyzer = EmotionAnalyzer()


class EmotionRequest(BaseModel):
    text: str
    target_id: str
    target_type: str  # OUTPUT | SOURCE


class EmotionResponse(BaseModel):
    target_id: str
    target_type: str
    language: str
    dominant_emotion: str
    confidence: float
    joy: float = 0.0
    sadness: float = 0.0
    anger: float = 0.0
    fear: float = 0.0
    surprise: float = 0.0
    disgust: float = 0.0
    trust: float = 0.0
    anticipation: float = 0.0
    raw_scores: Dict[str, float] = {}


@router.post("/analyze-emotions", response_model=EmotionResponse)
async def analyze_emotions(request: EmotionRequest):
    logger.info(
        "analyzing_emotions",
        target_id=request.target_id,
        target_type=request.target_type,
    )
    try:
        result = await analyzer.analyze(request.text)
        return EmotionResponse(
            target_id=request.target_id,
            target_type=request.target_type,
            **result,
        )
    except Exception as e:
        logger.error(
            "emotion_analysis_failed",
            target_id=request.target_id,
            error=str(e),
        )
        raise HTTPException(status_code=500, detail=str(e))
