from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

from app.config import settings
from app.routers import processing, emotions, health
from app.logging_config import setup_logging

setup_logging()

app = FastAPI(
    title="Artifact Platform - Processing Worker",
    description="Handles PDF extraction, OCR, and emotion analysis",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.api_url],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix="/api", tags=["health"])
app.include_router(processing.router, prefix="/api", tags=["processing"])
app.include_router(emotions.router, prefix="/api", tags=["emotions"])

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=settings.port,
        reload=settings.debug,
        workers=settings.workers,
    )
