import { apiClient, ApiError } from '../../../lib/apiClient';
import { env } from '../../../config/env';
import { uploadResponseSchema, type UploadResponse } from '../types';

const MAX_BYTES = env.VITE_MAX_FILE_SIZE_MB * 1024 * 1024;

export function validatePdfFile(file: File): void {
  const isPdfExtension = file.name.toLowerCase().endsWith('.pdf');
  const isPdfMime = file.type === 'application/pdf' || file.type === '';

  if (!isPdfExtension || !isPdfMime) {
    throw new ApiError('Sirf valid PDF files (.pdf) upload ki ja sakti hain.', 400);
  }

  if (file.size === 0) {
    throw new ApiError('Uploaded PDF file khali (0 bytes) hai.', 400);
  }

  if (file.size > MAX_BYTES) {
    throw new ApiError(
      `File size ${env.VITE_MAX_FILE_SIZE_MB}MB ki limit se zyada hai.`,
      413
    );
  }
}

export async function uploadPdf(
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadResponse> {
  // Client-side security guard before hitting the network
  validatePdfFile(file);

  const formData = new FormData();
  formData.append('file', file);

  const response = await apiClient.post('/api/v1/documents/upload-pdf', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (progressEvent) => {
      if (progressEvent.total && onProgress) {
        const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onProgress(percent);
      }
    },
  });

  // Strict runtime validation of backend response
  const parsed = uploadResponseSchema.safeParse(response.data);
  if (!parsed.success) {
    console.error('Invalid upload response schema:', parsed.error.issues);
    throw new ApiError('Backend se unexpected response format mila.', 500);
  }

  return parsed.data;
}