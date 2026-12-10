import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, Layers, Check, Trash2, Loader2, AlertTriangle } from 'lucide-react';
import type { IndexedDocument } from '../types';
import { DropzoneUploader } from './DropzoneUploader';
import { AppLogo } from '../../../components/ui/AppLogo';

interface DocumentSidebarProps {
  documents: IndexedDocument[];
  isLoading?: boolean;
  deletingId?: string | null;
  selectedFile: string | null;
  onSelectFile: (filename: string | null) => void;
  onUploadSuccess: (doc: IndexedDocument) => void;
  onRemoveDocument: (documentId: string) => void;
}

export function DocumentSidebar({
  documents,
  isLoading = false,
  deletingId = null,
  selectedFile,
  onSelectFile,
  onUploadSuccess,
  onRemoveDocument,
}: DocumentSidebarProps) {
  const [docToDelete, setDocToDelete] = useState<IndexedDocument | null>(null);

  // Close modal on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && docToDelete && !deletingId) {
        setDocToDelete(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [docToDelete, deletingId]);

  const handleConfirmDelete = () => {
    if (!docToDelete) return;
    onRemoveDocument(docToDelete.document_id);
    setDocToDelete(null);
  };

  return (
    <>
      <aside className="flex h-full w-76 shrink-0 flex-col border-r border-stone-200/90 bg-[#F4F2EC]">
        {/* Brand Header */}
        <div className="flex items-center gap-2.5 border-b border-stone-200/80 px-5 py-4">
          <AppLogo size="sm" />
          <div>
            <h1 className="font-serif-display text-lg font-semibold leading-none tracking-tight text-stone-900">
              CiteFlow
            </h1>
            <p className="mt-0.5 text-[11px] font-medium text-stone-500">
              Document Intelligence
            </p>
          </div>
        </div>

        {/* Uploader */}
        <div className="border-b border-stone-200/80 p-4">
          <DropzoneUploader onUploadSuccess={onUploadSuccess} />
        </div>

        {/* Sources List */}
        <div className="flex flex-1 flex-col overflow-hidden p-4">
          <div className="mb-2.5 flex items-center justify-between px-1">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
              <Layers className="h-3.5 w-3.5" />
              Sources ({documents.length})
            </span>
            {selectedFile && (
              <button
                onClick={() => onSelectFile(null)}
                className="text-[11px] font-medium text-orange-700 hover:underline"
              >
                Reset scope
              </button>
            )}
          </div>

          {/* All Sources Scope */}
          <button
            onClick={() => onSelectFile(null)}
            className={`mb-2 flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
              selectedFile === null
                ? 'bg-stone-900 text-stone-50 shadow-xs'
                : 'text-stone-600 hover:bg-stone-200/70 hover:text-stone-900'
            }`}
          >
            <span>All Indexed Sources</span>
            {selectedFile === null && <Check className="h-3.5 w-3.5" />}
          </button>

          {/* Individual PDF Cards */}
          <div className="flex-1 space-y-1.5 overflow-y-auto pr-0.5">
            {isLoading ? (
              <div className="mt-6 flex items-center justify-center gap-2 text-xs text-stone-500">
                <Loader2 className="h-4 w-4 animate-spin text-orange-700" />
                <span>Loading indexed sources...</span>
              </div>
            ) : documents.length === 0 ? (
              <div className="mt-6 rounded-xl border border-stone-200 bg-white/60 p-4 text-center">
                <p className="text-xs leading-relaxed text-stone-500">
                  No documents indexed yet. Upload a PDF above to begin researching.
                </p>
              </div>
            ) : (
              documents.map((doc) => {
                const isSelected = selectedFile === doc.filename;
                const isDeleting = deletingId === doc.document_id;

                return (
                  <div
                    key={doc.document_id}
                    onClick={() =>
                      !isDeleting && onSelectFile(isSelected ? null : doc.filename)
                    }
                    className={`group relative flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 transition-all ${
                      isDeleting ? 'pointer-events-none opacity-50' : ''
                    } ${
                      isSelected
                        ? 'border-orange-300 bg-white shadow-xs ring-1 ring-orange-200'
                        : 'border-transparent bg-white/70 hover:border-stone-200 hover:bg-white'
                    }`}
                  >
                    <FileText
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        isSelected ? 'text-orange-700' : 'text-stone-400'
                      }`}
                    />
                    <div className="min-w-0 flex-1 pr-6">
                      <p className="truncate text-xs font-medium text-stone-800">
                        {doc.filename}
                      </p>
                      <p className="mt-0.5 text-[11px] text-stone-500">
                        {doc.pages_processed} pages • {doc.chunks_stored} chunks
                      </p>
                    </div>

                    {/* Trash Button with Custom Tooltip */}
                    {isDeleting ? (
                      <Loader2 className="absolute right-2.5 top-2.5 h-3.5 w-3.5 animate-spin text-red-600" />
                    ) : (
                      <div className="group/tip absolute right-2 top-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDocToDelete(doc);
                          }}
                          aria-label={`Delete ${doc.filename}`}
                          className="rounded-md p-1.5 text-stone-400 opacity-0 transition-all hover:bg-red-50 hover:text-red-600 group-hover:opacity-100 focus:opacity-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>

                        {/* Hover Tooltip */}
                        <span className="pointer-events-none absolute -top-7 right-0 z-20 whitespace-nowrap rounded-md bg-stone-900 px-2 py-0.5 text-[10px] font-medium text-stone-50 opacity-0 shadow-sm transition-opacity group-hover/tip:opacity-100">
                          Delete document
                        </span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </aside>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {docToDelete && (
          <div
            onClick={() => setDocToDelete(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/40 p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl"
            >
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 ring-1 ring-red-200">
                  <AlertTriangle className="h-5 w-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="font-serif-display text-xl font-semibold text-stone-900">
                    Delete Document
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                    Are you sure you want to delete{' '}
                    <span className="font-semibold break-all text-stone-900">
                      "{docToDelete.filename}"
                    </span>
                    ? This will permanently remove all{' '}
                    <span className="font-medium text-stone-800">
                      {docToDelete.chunks_stored} indexed chunks
                    </span>{' '}
                    from your knowledge base.
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setDocToDelete(null)}
                  className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-700 transition-colors hover:bg-stone-100"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Confirm Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}