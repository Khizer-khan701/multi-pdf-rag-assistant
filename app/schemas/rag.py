from pydantic import BaseModel, Field
from typing import Literal

class UploadResponse(BaseModel):
    status: str
    document_id: str
    filename: str
    pages_processed: int
    chunks_stored: int

class QuestionRequest(BaseModel):
    question: str= Field(..., min_length=2, max_length=1000)
    filter_by_file: str | None = Field(default=None,description="Optional: restrict search to specific pdf filename")

class Citation(BaseModel):
    source_file: str= Field(description="Exact pdf file name from which the fact was taken")
    page_number: int= Field(description="Exact 1-based page number in the pdf")
    snippet: str= Field(description="Short exact phrase or sentence supporting the answer")

class RAGAnswerResponse(BaseModel):
    answer: str= Field(description="Clear, accurate answer grounded strictly in the provided context")
    citations: list[Citation]=Field(default_factory=list,description="List of exact source files and page numbers used to construct the answer")
    confidence: Literal["high", "medium", "low"]= Field(description="high, medium, or low based on context availability")

class DocumentSummary(BaseModel):
    document_id: str
    file_name: str
    chunks_count: int
    