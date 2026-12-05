from pathlib import Path
from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent.parent
ENV_FILE = BASE_DIR / ".env"


class Setting(BaseSettings):
    APP_NAME: str = "Multi-PDF RAG Assistant"
    VERSION: str = "1.0.0"
    DESCRIPTION: str = "Production Multi-PDF RAG Assistant powered by Gemini & ChromaDB"
    GOOGLE_API_KEY: str = Field(
        validation_alias=AliasChoices("GOOGLE_API_KEY", "GEMINI_API_KEY")
    )
    EMBEDDING_MODEL: str = "gemini-embedding-001"
    LLM_MODEL: str = "gemini-3.5-flash-lite"
    COLLECTION_NAME: str = "rag_documents"
    CHROMA_PERSIST_DIR: str = "./chroma_db"
    TEMP_UPLOAD_DIR: str = "./temp_uploads"
    UPLOAD_DIR: str = "./temp_uploads"
    MAX_FILE_SIZE_MB: int = 20
    CHUNK_SIZE: int = 1000
    CHUNK_OVERLAP: int = 200
    TOP_K_RESULTS: int = 4

    model_config = SettingsConfigDict(
        env_file=str(ENV_FILE),
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Setting()