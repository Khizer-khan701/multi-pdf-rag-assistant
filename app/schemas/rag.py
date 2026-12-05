from pydantic import BaseModel, Field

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
    page_number: str= Field(description="Exact 1-based page number in the pdf")
    snippet: str= Field(description="Short exact phrase or sentence supporting the answer")

class RAGAnswerResponse(BaseModel):
    answer: str= Field(description="Clear, accurate answer grounded strictly in the provided context")
    citations: list[Citation]=Field(default_factory=list,description="List of exact source files and page numbers used to construct the answer")
    confidence: str= Field(description="high, medium, or low based on context availability")