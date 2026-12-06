import { FileText, Layers, Check, X } from 'lucide-react';
import type { IndexedDocument } from '../types';
import { DropzoneUploader } from './DropzoneUploader';
import { AppLogo } from '../../../components/ui/AppLogo';

interface DocumentSidebarProps {
  documents: IndexedDocument[];
  selectedFile: string | null;
  onSelectFile: (filename: string | null) => void;
  onUploadSuccess: (doc: IndexedDocument) => void;
  onRemoveDocument: (documentId: string) => void;
}

export function DocumentSidebar({
  documents,
  selectedFile,
  onSelectFile,
  onUploadSuccess,
  onRemoveDocument,
}: DocumentSidebarProps) {
  return (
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
          {documents.length === 0 ? (
            <div className="mt-6 rounded-xl border border-stone-200 bg-white/60 p-4 text-center">
              <p className="text-xs leading-relaxed text-stone-500">
                No documents indexed yet. Upload a PDF above to begin researching.
              </p>
            </div>
          ) : (
            documents.map((doc) => {
              const isSelected = selectedFile === doc.filename;
              return (
                <div
                  key={doc.document_id}
                  onClick={() => onSelectFile(isSelected ? null : doc.filename)}
                  className={`group relative flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 transition-all ${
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
                  <div className="min-w-0 flex-1 pr-4">
                    <p className="truncate text-xs font-medium text-stone-800">
                      {doc.filename}
                    </p>
                    <p className="mt-0.5 text-[11px] text-stone-500">
                      {doc.pages_processed} pages • {doc.chunks_stored} chunks
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveDocument(doc.document_id);
                    }}
                    title="Remove from sidebar"
                    className="absolute right-2 top-2.5 hidden rounded p-0.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 group-hover:block"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </aside>
  );
}