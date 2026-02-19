from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    port: int = 8000
    debug: bool = False
    workers: int = 4
    api_url: str = "http://localhost:3001"

    # Storage
    storage_endpoint: Optional[str] = None
    storage_bucket: str = "artifacts"
    aws_access_key_id: Optional[str] = None
    aws_secret_access_key: Optional[str] = None
    aws_region: str = "auto"
    storage_public_url: Optional[str] = None

    # Redis
    redis_host: str = "localhost"
    redis_port: int = 6379
    redis_password: Optional[str] = None

    # NLP models
    emotion_model: str = "j-hartmann/emotion-english-distilroberta-base"
    multilingual_emotion_model: str = "SamLowe/roberta-base-go_emotions"

    class Config:
        env_file = "../../.env"
        extra = "ignore"


settings = Settings()
