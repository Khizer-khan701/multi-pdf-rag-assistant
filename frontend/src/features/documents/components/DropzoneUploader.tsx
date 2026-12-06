import { useRef, useState, type DragEvent, type ChangeEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Upload, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { uploadPdf } from '../api/documentsApi';
import type { IndexedDocument } from '../types';
import { ApiError } from '../../../lib/apiClient';
import { env } from '../../../config/env';

interface DropzoneUploaderProps {
  onUploadSuccess: (doc: IndexedDocument) => void;
}

export function DropzoneUploader({ onUploadSuccess }: DropzoneUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const mutation = useMutation({
    mutationFn: (file: File) => uploadPdf(file, (pct) => setProgress(pct)),
    onSuccess: (data) => {
      setStatusMessage({
        type: 'success',
        text: `Indexed "${data.filename}" (${data.chunks_stored} chunks)`,
      });
      setProgress(0);
      onUploadSuccess({
        document_id: data.document_id,
        filename: data.filename,
        pages_processed: data.pages_processed,
        chunks_stored: data.chunks_stored,
        uploadedAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
    },
    onError: (err) => {
      const message =
        err instanceof ApiError
          ? err.message
          : 'An error occurred while uploading the PDF.';
      setStatusMessage({ type: 'error', text: message });
      setProgress(0);
    },
  });

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setStatusMessage(null);
    setProgress(0);
    mutation.mutate(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFile(e.target.files?.[0]);
    e.target.value = '';
  };

  return (
    <div className="space-y-2.5">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => !mutation.isPending && inputRef.current?.click()}
        className={`cursor-pointer rounded-xl border border-dashed px-4 py-4 text-center transition-all ${
          isDragging
            ? 'border-orange-600 bg-orange-50/70'
            : 'border-stone-300 bg-white hover:border-stone-400 hover:bg-stone-50'
        } ${mutation.isPending ? 'pointer-events-none opacity-80' : ''}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleChange}
          className="hidden"
        />

        <div className="flex items-center justify-center gap-3">
          {mutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin text-orange-700" />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-stone-100 text-stone-700">
              <Upload className="h-4 w-4" />
            </div>
          )}

          <div className="text-left">
            <p className="text-xs font-semibold text-stone-800">
              {mutation.isPending ? 'Indexing document...' : 'Add PDF Source'}
            </p>
            <p className="text-[11px] text-stone-500">
              Drop file or browse • Max {env.VITE_MAX_FILE_SIZE_MB}MB
            </p>
          </div>
        </div>

        {mutation.isPending && (
          <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-stone-200">
            <div
              className="h-full bg-orange-700 transition-all duration-300"
              style={{ width: `${Math.max(progress, 18)}%` }}
            />
          </div>
        )}
      </div>

      {statusMessage && (
        <div
          className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
            statusMessage.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          )}
          <span className="leading-snug">{statusMessage.text}</span>
        </div>
      )}
    </div>
  );
}