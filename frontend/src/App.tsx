import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DocumentSidebar } from './features/documents/components/DocumentSidebar';
import { ChatCanvas } from './features/chat/components/ChatCanvas';
import { CitationDrawer } from './features/chat/components/CitationDrawer';
import {
  fetchDocuments,
  deleteDocument,
} from './features/documents/api/documentsApi';
import type { IndexedDocument } from './features/documents/types';
import type { Citation } from './features/chat/types';

export default function App() {
  const queryClient = useQueryClient();
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [activeCitation, setActiveCitation] = useState<Citation | null>(null);

  // Fetch live documents from ChromaDB
  const { data: documents = [], isLoading: isLoadingDocs } = useQuery({
    queryKey: ['documents'],
    queryFn: async (): Promise<IndexedDocument[]> => {
      const list = await fetchDocuments();
      return list.map((doc) => ({
        ...doc,
        uploadedAt: 'Indexed',
      }));
    },
  });

  // Delete document from ChromaDB
  const deleteMutation = useMutation({
    mutationFn: deleteDocument,
    onSuccess: (_, deletedDocId) => {
      const deletedDoc = documents.find((d) => d.document_id === deletedDocId);
      if (deletedDoc && selectedFile === deletedDoc.filename) {
        setSelectedFile(null);
      }
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
  });

  const handleUploadSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ['documents'] });
  };

  const handleRemoveDocument = (documentId: string) => {
    deleteMutation.mutate(documentId);
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#FAF9F6] text-stone-900">
      <DocumentSidebar
        documents={documents}
        isLoading={isLoadingDocs}
        deletingId={deleteMutation.isPending ? deleteMutation.variables : null}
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