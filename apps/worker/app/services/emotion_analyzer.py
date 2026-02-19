import asyncio
from functools import lru_cache
from typing import Dict, Any
import structlog

from app.config import settings

logger = structlog.get_logger()

# Emotion label mapping to the 8 Plutchik emotions
LABEL_MAPPING: Dict[str, str] = {
    # j-hartmann model labels
    "joy": "joy",
    "sadness": "sadness",
    "anger": "anger",
    "fear": "fear",
    "surprise": "surprise",
    "disgust": "disgust",
    "neutral": "neutral",
    # go_emotions → Plutchik mapping
    "admiration": "trust",
    "amusement": "joy",
    "annoyance": "anger",
    "approval": "trust",
    "caring": "trust",
    "confusion": "surprise",
    "curiosity": "anticipation",
    "desire": "anticipation",
    "disappointment": "sadness",
    "disapproval": "disgust",
    "embarrassment": "fear",
    "excitement": "anticipation",
    "gratitude": "trust",
    "grief": "sadness",
    "love": "joy",
    "nervousness": "fear",
    "optimism": "anticipation",
    "pride": "joy",
    "realization": "surprise",
    "relief": "joy",
    "remorse": "sadness",
    "trust": "trust",
    "anticipation": "anticipation",
}

PLUTCHIK_EMOTIONS = ["joy", "sadness", "anger", "fear", "surprise", "disgust", "trust", "anticipation"]


@lru_cache(maxsize=1)
def _load_emotion_pipeline():
    from transformers import pipeline
    logger.info("loading_emotion_model", model=settings.emotion_model)
    return pipeline(
        "text-classification",
        model=settings.emotion_model,
        top_k=None,
        truncation=True,
        max_length=512,
    )


class EmotionAnalyzer:

    async def analyze(self, text: str) -> Dict[str, Any]:
        if not text or not text.strip():
            return self._neutral_result()

        # Language detection
        language = self._detect_language(text)

        # Run model in executor (CPU-bound)
        loop = asyncio.get_event_loop()
        result = await loop.run_in_executor(None, self._run_model, text)

        # Map to Plutchik vector
        vector = {e: 0.0 for e in PLUTCHIK_EMOTIONS}
        raw_scores: Dict[str, float] = {}

        for item in result:
            label = item["label"].lower()
            score = float(item["score"])
            raw_scores[label] = score
            mapped = LABEL_MAPPING.get(label)
            if mapped and mapped in vector:
                vector[mapped] = max(vector[mapped], score)

        # Dominant emotion
        dominant_emotion = max(vector, key=lambda k: vector[k]) if any(v > 0 for v in vector.values()) else "neutral"
        confidence = vector.get(dominant_emotion, 0.0)

        return {
            "language": language,
            "dominant_emotion": dominant_emotion,
            "confidence": confidence,
            **vector,
            "raw_scores": raw_scores,
        }

    @staticmethod
    def _run_model(text: str):
        pipe = _load_emotion_pipeline()
        # Truncate very long texts to first 2000 chars
        truncated = text[:2000] if len(text) > 2000 else text
        results = pipe(truncated)
        # pipeline returns list of list when top_k=None
        return results[0] if isinstance(results[0], list) else results

    @staticmethod
    def _detect_language(text: str) -> str:
        try:
            from langdetect import detect
            return detect(text[:500])
        except Exception:
            return "unknown"

    @staticmethod
    def _neutral_result() -> Dict[str, Any]:
        return {
            "language": "unknown",
            "dominant_emotion": "neutral",
            "confidence": 1.0,
            "joy": 0.0,
            "sadness": 0.0,
            "anger": 0.0,
            "fear": 0.0,
            "surprise": 0.0,
            "disgust": 0.0,
            "trust": 0.0,
            "anticipation": 0.0,
            "raw_scores": {},
        }
