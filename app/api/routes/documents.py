import os
import uuid
import shutil
from fastapi import APIRouter, UploadFile, File, HTTPException, status
from fastapi.concurrency import run_in_threadpool
from app.core.config import settings
from app.core.logging import logger
from app.schemas.rag import UploadResponse, QuestionRequest, RAGAnswerResponse
from app.services.ingestion import (
    ingest_pdf,
    DocumentIngestionError,
    DuplicateDocumentError,
)
from app.services.retrieval import answer_question

router = APIRouter(prefix="/api/v1/documents", tags=["Documents & RAG"])

MAX_BYTES = settings.MAX_FILE_SIZE_MB * 1024 * 1024

@router.post(
    "/upload-pdf",
    response_model=UploadResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_pdf(file: UploadFile = File(...)):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only valid PDF files (.pdf) can be uploaded",
        )

    # 2. Validate file size before writing to disk
    file.file.seek(0, os.SEEK_END)
    file_size = file.file.tell()
    file.file.seek(0)

    if file_size == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded PDF file Empty (0 bytes).",
        )

    if file_size > MAX_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File size exceeds the {settings.MAX_FILE_SIZE_MB}MB limit.",
        )

    # 3. Save with unique UUID filename to prevent concurrent overwrite
    safe_temp_name = f"{uuid.uuid4()}_{os.path.basename(file.filename)}"
    temp_path = os.path.join(settings.TEMP_UPLOAD_DIR, safe_temp_name)

    try:
        with open(temp_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # Run blocking ingestion in threadpool
        result = await run_in_threadpool(ingest_pdf, temp_path, file.filename)
        return result

    except DuplicateDocumentError as e:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(e))
    except DocumentIngestionError as e:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(e))
    except Exception as e:
        logger.exception(f"Unexpected error during PDF upload: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An internal server error occurred while processing the PDF.",
        )
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)

@router.post("/ask", response_model=RAGAnswerResponse)
async def ask_question(payload: QuestionRequest):
    try:
        response = await run_in_threadpool(
            answer_question, payload.question, payload.filter_by_file
        )
        return response
    except Exception as e:
        logger.exception(f"Unexpected error during RAG query: {e}")
        if "503" in str(e) or "UNAVAILABLE" in str(e):
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="The AI model is currently experiencing high demand. Please try again in a few moments.",
            )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while generating the answer. Please try again.",
        )