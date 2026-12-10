from functools import lru_cache
from langchain_google_genai import ChatGoogleGenerativeAI
from app.schemas.rag import RAGAnswerResponse
from app.core.logging import logger
from langchain_core.prompts import ChatPromptTemplate
from app.services.vector_store import get_vector_store
from app.core.config import settings

SYSTEM_PROMPT = """You are a precise enterprise policy and study assistant.
Answer the user's question using ONLY the provided context snippets from uploaded PDF documents.

Rules:
1. Do NOT use outside knowledge or make assumptions beyond the provided text.
2. If the answer is not present in the context, clearly state that the uploaded documents do not contain this information, return an empty citations list, and set confidence to "low".
3. For every fact you state, include an accurate citation with the exact `source_file`, `page_number`, and a brief verbatim `snippet` from that chunk.
4. Keep the answer clear, structured, and directly responsive to the question."""

@lru_cache(maxsize=1)
def get_structured_llm()->ChatGoogleGenerativeAI:
        llm=ChatGoogleGenerativeAI(
        model="gemini-3.5-flash-lite",
        temperature=0.0,
        google_api_key=settings.GOOGLE_API_KEY
    )
        return  llm.with_structured_output(RAGAnswerResponse)

def format_context(docs)->str:
    formatted_chunks=[]
    for idx, docs in enumerate(docs):
        source=docs.metadata.get("source_file","Unkown")
        page=docs.metadata.get("page_number","Unknown")
        formatted_chunks.append(
            f"[Chunk {idx} | source_file: {source} | page_number: {page}]\n{docs.page_content}"
        )
    return "\n\n---\n\n".join(formatted_chunks)

def answer_question(question: str, filter_by_file: str | None=None)->RAGAnswerResponse:
    logger.info(f"Processing Query: 'question[:60]'| filter={filter_by_file}")
    vector_store=get_vector_store()
    search_kwargs={"k":5}
    if filter_by_file:
        search_kwargs["filter"]={"source_file":filter_by_file}
    retriever=vector_store.as_retriever(search_kwargs=search_kwargs)
    retrieved_docs=retriever.invoke(question)
    
    if not retrieved_docs:
        logger.warning(f"No matching chunks found in vector store")
        return RAGAnswerResponse(
            answer="There is no information about that question from the uploaded documents",
            citations=[],
            confidence="low"
        )
    
    context_text=format_context(retrieved_docs)
    prompt=ChatPromptTemplate.from_messages(
        [
            ("system",SYSTEM_PROMPT),
            ("human","Context:\n{context}\n\nQuestion: {question}")
        ]
    )
    chain=prompt | get_structured_llm()
    response: RAGAnswerResponse=chain.invoke({
        "context":context_text,
        "question":question
    })
    logger.info(
        f"Answer Generated | citations={len(response.citations)} | confidenece={response.confidence}"
    )
    return response

def fetch_documents():
    vector_store=get_vector_store()
    all_docs=vector_store.get(include=["metadatas"])
    all_docs_metadata=all_docs["metadatas"]
    grouped_docs={}
    for meta in all_docs_metadata:
        doc_id=meta.get("document_id")
        if doc_id not in grouped_docs:
            grouped_docs[doc_id]={
                "document_id":doc_id,
                "file_name":meta.get("source_file","Unknown"),
                "chunks_count":0
            }
        grouped_docs[doc_id]["chunks_count"]+=1
    return list(grouped_docs.values())

def delete_file(doc_id):
    vector_store=get_vector_store()
    existing_chunks=vector_store.get(where={"document_id":doc_id})
    chunk_ids=existing_chunks.get("ids",[])
    if not chunk_ids:
        raise ValueError(f"Document with ID {doc_id} not found")
    vector_store.delete(ids=chunk_ids)
    return{
        "document_id":doc_id,
        "deleted_chunks":len(chunk_ids),
        "message":"Document Deleted Successfully"
    }