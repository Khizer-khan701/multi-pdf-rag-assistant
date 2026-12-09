# CiteFlow — Document & Policy Intelligence

**CiteFlow** is a production-grade, full-stack Retrieval-Augmented Generation (RAG) workspace built for verifiable, zero-hallucination research across multiple PDFs. Every generated answer is strictly grounded in your uploaded documents with confidence scoring and clickable, page-level verbatim citations.

---

## Key Features

- **Multi-PDF Ingestion with SHA-256 Deduplication:** Drag-and-drop PDF uploads protected by client-side and server-side guards (20MB limit, MIME/extension validation, and non-blocking `run_in_threadpool` processing). Content-based SHA-256 hashing prevents duplicate indexing even if a file is renamed.
- **Scoped & Cross-Document Search:** Query across your entire indexed knowledge base or scope retrieval to a single PDF document with one click.
- **Zero-Hallucination Structured Outputs:** Powered by Google Gemini (`gemini-2.5-flash`) with strict Pydantic JSON schemas (`RAGAnswerResponse`) that enforce confidence levels (`High`, `Medium`, `Low`) and refuse to fabricate answers when context is missing.
- **Clickable Source Verification Drawer:** Every response renders numbered citation pills. Clicking any source opens a smooth slide-over **Source Verification Drawer** displaying the exact filename, page number, and verbatim supporting excerpt.
- **Warm Editorial Workspace:** Designed for deep reading with a Claude/NotebookLM-inspired interface, starter research prompts, XSS-safe Markdown rendering, and `AbortController` request cancellation.

---

## System Architecture

```mermaid
flowchart LR
    subgraph Frontend["Frontend (React + TypeScript + Vite)"]
        UI[Dropzone & Document Sidebar]
        Chat[Editorial Chat Canvas]
        Drawer[Source Verification Drawer]
    end

    subgraph Backend["Backend (FastAPI + LangChain)"]
        Val[Validation & SHA-256 Hash]
        Loader[PyPDFLoader & Text Splitter]
        Ret[Scoped Vector Retriever]
        LLM[Gemini 2.5 Flash + Pydantic Schema]
    end

    DB[(ChromaDB Local Vector Store)]

    UI -->|POST /upload-pdf| Val
    Val -->|Temp UUID File| Loader
    Loader -->|Chunks + Metadata| DB

    Chat -->|POST /ask + optional file filter| Ret
    DB <-->|Similarity Search| Ret
    Ret -->|Top-K Context| LLM
    LLM -->|Validated JSON + Citations| Chat
    Chat -->|Click Citation Chip| Drawer
```

---

## Tech Stack

**Backend**
- **Framework:** FastAPI, Uvicorn, Python 3.11+
- **AI & Orchestration:** LangChain, Google Gemini (`gemini-2.5-flash`), PyPDFLoader
- **Vector Store:** ChromaDB (local disk persistence)
- **Validation & Safety:** Pydantic v2, SHA-256 hashing, non-blocking threadpool execution

**Frontend**
- **Core:** React 19, TypeScript, Vite
- **Styling & Motion:** Tailwind CSS v4, Framer Motion, Lucide React
- **Data & Validation:** TanStack React Query, Axios (with centralized interceptors), Zod (runtime API & env validation)
- **Rendering:** ReactMarkdown

---

## Screenshots

| Main Research Workspace | Source Verification Drawer |
| :---: | :---: |
| ![Main Workspace](docs/screenshots/workspace.png) | ![Citation Drawer](docs/screenshots/citation-drawer.png) |

---

## Local Setup & Installation

### Prerequisites
- Python 3.11+
- Node.js 18+
- A Google AI Studio API Key ([Get one here](https://aistudio.google.com/))

### 1. Clone the Repository
```bash
git clone [https://github.com/your-username/citeflow.git](https://github.com/your-username/citeflow.git)
cd citeflow
```

### 2. Backend Setup (FastAPI)
```bash
# Create and activate virtual environment
python -m venv env

# Windows (PowerShell)
.\env\Scripts\Activate.ps1
# macOS / Linux
source env/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env
# Open .env and add your GOOGLE_API_KEY

# Run the FastAPI server
uvicorn app.main:app --reload
```
The backend API will be available at `http://127.0.0.1:8000` (Swagger UI at `http://127.0.0.1:8000/docs`).

### 3. Frontend Setup (React + Vite)
Open a new terminal window:
```bash
cd frontend

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env

# Start the development server
npm run dev
```
Open `http://localhost:5173` in your browser to start using **CiteFlow**.