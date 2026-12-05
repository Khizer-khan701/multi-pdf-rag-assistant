import hashlib
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from app.core.config import settings
from app.core.logging import logger
from app.services.vector_store import get_vector_store
from app.schemas.rag import UploadResponse

class DocumentIngestionError(Exception):
    pass

class DuplicateDocumentError(Exception):
    pass

def compute_hash_file(file_path: str)->str:
    sha256=hashlib.sha256()
    with open(file_path, "rb") as f:
        for chunk in iter(lambda: f.read(8192),b""):
            sha256.update(chunk)
    return sha256.hexdigest()

def ingest_pdf(file_path: str, original_filename: str)->UploadResponse:
    logger.info(f"Starting ingestion for file: {original_filename}")
    doc_hash=compute_hash_file(file_path)
    vector_store=get_vector_store()
    
    existing=vector_store.get(where={"document_id":doc_hash},limit=1)
    if existing and existing.get("ids"):
        logger.warning(f"Duplicate document rejected: {original_filename} (hash={doc_hash[:12]})")
        raise DuplicateDocumentError(
            f"This pdf ({original_filename}) already present in the system"
        )
    try:
        loader=PyPDFLoader(file_path)
        documents= loader.load()
    except Exception as e:
        logger.error(f"PyPDFLoader failed for {original_filename}: {e}")
        raise DocumentIngestionError(
            "This pdf file may be corrupt so it can't be read"
        )
    if not documents:
        raise DocumentIngestionError("There is no pages in the pdf. Pdf is empty")
    
    non_empty_docs=[doc for doc in documents if doc.page_content.strip()]
    if not non_empty_docs:
        raise DocumentIngestionError(
            "There is no extractable content in this pdf. May be this is scanned pdf"
        )
    splitter=RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200,
        separators=["\n\n","\n",". "," "," "]
    )
    
    chunks=splitter.split_documents(non_empty_docs)
    
    chunk_ids=[]
    for idx, chunk in enumerate(chunks):
        chunk.metadata={
            "document_id":doc_hash,
            "source_file": original_filename,
            "page_number":chunk.metadata.get("page",0) + 1,
            "chunk_idx": idx
        }
        chunk_ids.append(f"{doc_hash}-{idx}")
    
    vector_store.add_documents(documents=chunks,ids=chunk_ids)
    logger.info(
        f"Successfully ingested '{original_filename}': {len(non_empty_docs)} pages, {len(chunks)} chunks."
    )
    return UploadResponse(
        status="success",
        document_id=doc_hash[:16],
        filename=original_filename,
        pages_processed=len(non_empty_docs),
        chunks_stored=len(chunks)
    )


        
    