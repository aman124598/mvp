import io
import re
import asyncio
import tempfile
import os
from typing import Optional, Dict, Any
import httpx
import structlog

logger = structlog.get_logger()


class DocumentProcessor:
    """
    Handles PDF extraction (via PyMuPDF/pdfplumber), image OCR (pytesseract),
    and URL content fetching.
    """

    async def process(
        self,
        source_id: str,
        source_type: str,
        file_url: Optional[str] = None,
        origin_url: Optional[str] = None,
    ) -> Dict[str, Any]:
        if source_type == "PDF":
            return await self._process_pdf(file_url)
        elif source_type == "IMAGE":
            return await self._process_image(file_url)
        elif source_type == "URL":
            return await self._process_url(origin_url)
        else:
            return {"status": "completed", "raw_text": None, "cleaned_text": None}

    # ─── PDF Processing ───────────────────────────────────────────────────────

    async def _process_pdf(self, file_url: str) -> Dict[str, Any]:
        logger.info("processing_pdf", url=file_url)
        raw_bytes = await self._download(file_url)

        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, self._extract_pdf_sync, raw_bytes)

    def _extract_pdf_sync(self, raw_bytes: bytes) -> Dict[str, Any]:
        try:
            import fitz  # PyMuPDF

            doc = fitz.open(stream=raw_bytes, filetype="pdf")
            pages_text = []
            for page in doc:
                text = page.get_text()
                pages_text.append(text)
            doc.close()

            raw_text = "\n\n".join(pages_text)
            if len(raw_text.strip()) < 100:
                # Likely scanned PDF, fallback to OCR
                return self._ocr_pdf_sync(raw_bytes, page_count=len(pages_text))

            cleaned_text = self._clean_text(raw_text)
            word_count = len(cleaned_text.split())
            return {
                "raw_text": raw_text,
                "cleaned_text": cleaned_text,
                "page_count": len(pages_text),
                "word_count": word_count,
                "ocr_confidence": None,
                "status": "completed",
            }
        except Exception as e:
            logger.error("pdf_extraction_failed", error=str(e))
            raise

    def _ocr_pdf_sync(self, raw_bytes: bytes, page_count: int) -> Dict[str, Any]:
        """Fallback OCR for scanned PDFs using pytesseract via PDF→image conversion."""
        try:
            import fitz
            import pytesseract
            from PIL import Image

            doc = fitz.open(stream=raw_bytes, filetype="pdf")
            pages_text = []
            confidences = []

            for page in doc:
                mat = fitz.Matrix(2.0, 2.0)  # 2x scale for better OCR
                clip = page.get_pixmap(matrix=mat)
                img = Image.frombytes("RGB", [clip.width, clip.height], clip.samples)
                data = pytesseract.image_to_data(
                    img, output_type=pytesseract.Output.DICT, lang="eng"
                )
                text = pytesseract.image_to_string(img, lang="eng")
                pages_text.append(text)
                # Compute mean confidence per page
                confs = [int(c) for c in data["conf"] if str(c).isdigit() and int(c) > 0]
                if confs:
                    confidences.append(sum(confs) / len(confs))

            doc.close()
            raw_text = "\n\n".join(pages_text)
            cleaned_text = self._clean_text(raw_text)
            avg_confidence = sum(confidences) / len(confidences) / 100 if confidences else None

            return {
                "raw_text": raw_text,
                "cleaned_text": cleaned_text,
                "page_count": page_count,
                "word_count": len(cleaned_text.split()),
                "ocr_confidence": avg_confidence,
                "status": "completed",
            }
        except Exception as e:
            logger.error("ocr_pdf_failed", error=str(e))
            raise

    # ─── Image OCR ────────────────────────────────────────────────────────────

    async def _process_image(self, file_url: str) -> Dict[str, Any]:
        logger.info("processing_image", url=file_url)
        raw_bytes = await self._download(file_url)
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, self._ocr_image_sync, raw_bytes)

    def _ocr_image_sync(self, raw_bytes: bytes) -> Dict[str, Any]:
        try:
            import pytesseract
            from PIL import Image

            img = Image.open(io.BytesIO(raw_bytes))
            # Preprocessing: convert to grayscale
            img = img.convert("L")

            data = pytesseract.image_to_data(
                img, output_type=pytesseract.Output.DICT, lang="eng"
            )
            raw_text = pytesseract.image_to_string(img, lang="eng")
            confs = [int(c) for c in data["conf"] if str(c).isdigit() and int(c) > 0]
            avg_confidence = sum(confs) / len(confs) / 100 if confs else None

            cleaned_text = self._clean_text(raw_text)
            return {
                "raw_text": raw_text,
                "cleaned_text": cleaned_text,
                "page_count": 1,
                "word_count": len(cleaned_text.split()),
                "ocr_confidence": avg_confidence,
                "status": "completed",
            }
        except Exception as e:
            logger.error("image_ocr_failed", error=str(e))
            raise

    # ─── URL Fetching ─────────────────────────────────────────────────────────

    async def _process_url(self, url: str) -> Dict[str, Any]:
        logger.info("processing_url", url=url)
        try:
            async with httpx.AsyncClient(follow_redirects=True, timeout=30) as client:
                response = await client.get(url, headers={"User-Agent": "ArtifactBot/1.0"})
                response.raise_for_status()

            content_type = response.headers.get("content-type", "")
            if "pdf" in content_type:
                return await self._process_pdf_bytes(response.content)

            # Extract text from HTML
            text = self._extract_text_from_html(response.text)
            cleaned_text = self._clean_text(text)
            return {
                "raw_text": text,
                "cleaned_text": cleaned_text,
                "page_count": None,
                "word_count": len(cleaned_text.split()),
                "ocr_confidence": None,
                "status": "completed",
            }
        except Exception as e:
            logger.error("url_processing_failed", url=url, error=str(e))
            raise

    async def _process_pdf_bytes(self, raw_bytes: bytes) -> Dict[str, Any]:
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, self._extract_pdf_sync, raw_bytes)

    # ─── Utilities ────────────────────────────────────────────────────────────

    @staticmethod
    def _extract_text_from_html(html: str) -> str:
        """Simple HTML text extraction without heavy dependencies."""
        import re
        # Remove scripts and styles
        html = re.sub(r"<(script|style)[^>]*>.*?</\1>", "", html, flags=re.DOTALL | re.IGNORECASE)
        # Remove tags
        text = re.sub(r"<[^>]+>", " ", html)
        # Normalize whitespace
        text = re.sub(r"\s+", " ", text).strip()
        return text

    @staticmethod
    def _clean_text(text: str) -> str:
        """Normalize and clean extracted text."""
        if not text:
            return ""
        # Remove null bytes and control characters
        text = text.replace("\x00", "")
        text = re.sub(r"[\x01-\x08\x0b\x0c\x0e-\x1f\x7f]", "", text)
        # Normalize line breaks
        text = text.replace("\r\n", "\n").replace("\r", "\n")
        # Collapse multiple blank lines
        text = re.sub(r"\n{3,}", "\n\n", text)
        # Collapse multiple spaces on a line
        text = re.sub(r"[ \t]{2,}", " ", text)
        return text.strip()

    @staticmethod
    async def _download(url: str) -> bytes:
        async with httpx.AsyncClient(follow_redirects=True, timeout=60) as client:
            response = await client.get(url)
            response.raise_for_status()
            return response.content
