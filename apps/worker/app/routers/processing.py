from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
import structlog

from app.services.document_processor import DocumentProcessor

router = APIRouter()
logger = structlog.get_logger()
processor = DocumentProcessor()


class ProcessSourceRequest(BaseModel):
    source_id: str
    type: str  # PDF | IMAGE | URL | TEXT
    file_url: Optional[str] = None
    origin_url: Optional[str] = None


class ProcessSourceResponse(BaseModel):
    source_id: str
    raw_text: Optional[str] = None
    cleaned_text: Optional[str] = None
    page_count: Optional[int] = None
    word_count: Optional[int] = None
    ocr_confidence: Optional[float] = None
    status: str = "completed"


@router.post("/process-source", response_model=ProcessSourceResponse)
async def process_source(request: ProcessSourceRequest):
    logger.info("processing_source", source_id=request.source_id, type=request.type)
    try:
        result = await processor.process(
            source_id=request.source_id,
            source_type=request.type,
            file_url=request.file_url,
            origin_url=request.origin_url,
        )
        return ProcessSourceResponse(source_id=request.source_id, **result)
    except Exception as e:
        logger.error("processing_failed", source_id=request.source_id, error=str(e))
        raise HTTPException(status_code=500, detail=str(e))
