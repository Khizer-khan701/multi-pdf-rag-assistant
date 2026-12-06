import { useState, useEffect } from 'react';
import { DocumentSidebar } from './features/documents/components/DocumentSidebar';
import { ChatCanvas } from './features/chat/components/ChatCanvas';
import { CitationDrawer } from './features/chat/components/CitationDrawer';
import type { IndexedDocument } from './features/documents/types';
import type { Citation } from './features/chat/types';

const STORAGE_KEY = 'rag_indexed_documents';

export default function App() {
  const [documents, setDocuments] = useState<IndexedDocument[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [activeCitation, setActiveCitation] = useState<Citation | null>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(documents));
  }, [documents]);

  const handleUploadSuccess = (newDoc: IndexedDocument) => {
    setDocuments((prev) => [newDoc, ...prev]);
  };

  const handleRemoveDocument = (documentId: string) => {
    setDocuments((prev) => {
      const target = prev.find((d) => d.document_id === documentId);
      if (target && selectedFile === target.filename) {
        setSelectedFile(null);
      }
      return prev.filter((d) => d.document_id !== documentId);
    });
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#FAF9F6] text-stone-900">
      <DocumentSidebar
        documents={documents}
        selectedFile={selectedFile}
        onSelectFile={setSelectedFile}
        onUploadSuccess={handleUploadSuccess}
        onRemoveDocument={handleRemoveDocument}
      />

      <ChatCanvas
        selectedFile={selectedFile}
        onSelectCitation={setActiveCitation}
        hasDocuments={documents.length > 0}
      />

      <CitationDrawer
        citation={activeCitation}
        onClose={() => setActiveCitation(null)}
      />
    </div>
  );
}