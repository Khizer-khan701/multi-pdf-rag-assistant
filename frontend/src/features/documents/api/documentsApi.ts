import { z } from 'zod';
import { apiClient, ApiError } from '../../../lib/apiClient';
import { env } from '../../../config/env';

const UploadResponseSchema = z.object({
  message: z.string(),
  document_id: z.string(),
  filename: z.string(),
  pages_processed: z.number(),
  chunks_stored: z.number(),
});

const DocumentSummarySchema = z.object({
  document_id: z.string(),
  file_name: z.string(),
  chunks_count: z.number(),
  pages_processed: z.number().optional(),
});

const DeleteResponseSchema = z.object({
  document_id: z.string(),
  deleted_chunks: z.number(),
  message: z.string(),
});

export type UploadPdfResponse = z.infer<typeof UploadResponseSchema>;
export type DocumentSummaryResponse = {
  document_id: string;
  filename: string;
  chunks_stored: number;
  pages_processed: number;
};

export function validatePdfFile(file: File): void {
  const isPdfMime = file.type === 'application/pdf';
  const isPdfExt = file.name.toLowerCase().endsWith('.pdf');

  if (!isPdfMime && !isPdfExt) {
    throw new ApiError('Only valid PDF files (.pdf) are allowed.', 400);
  }

  if (file.size === 0) {
    throw new ApiError('The uploaded PDF file is empty (0 bytes).', 400);
  }

  const maxBytes = env.VITE_MAX_FILE_SIZE_MB * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new ApiError(
      `File size exceeds the ${env.VITE_MAX_FILE_SIZE_MB}MB limit.`,
      413
    );
  }
}

export async function uploadPdf(
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadPdfResponse> {
  validatePdfFile(file);

  const formData = new FormData();
  formData.append('file', file);

  const response = await apiClient.post('/api/v1/documents/upload-pdf', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (progressEvent) => {
      if (progressEvent.total && onProgress) {
        const pct = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onProgress(pct);
      }
    },
  });

  const parsed = UploadResponseSchema.safeParse(response.data);
  if (!parsed.success) {
    throw new ApiError('Received an unexpected response format from the server.', 500);
  }

  return parsed.data;
}

export async function fetchDocuments(): Promise<DocumentSummaryResponse[]> {
  const response = await apiClient.get('/api/v1/documents/');
  const parsed = z.array(DocumentSummarySchema).safeParse(response.data);
  if (!parsed.success) {
    throw new ApiError('Failed to validate documents list from server.', 500);
  }

  return parsed.data.map((doc) => ({
    document_id: doc.document_id,
    filename: doc.file_name,
    chunks_stored: doc.chunks_count,
    pages_processed: doc.pages_processed ?? 1,
  }));
}

export async function deleteDocument(docId: string): Promise<void> {
  const response = await apiClient.delete(`/api/v1/documents/delete/${docId}`);
  const parsed = DeleteResponseSchema.safeParse(response.data);
  if (!parsed.success) {
    throw new ApiError('Failed to validate delete response from server.', 500);
  }
}