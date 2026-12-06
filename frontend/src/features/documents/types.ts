import { z } from 'zod';

export const uploadResponseSchema = z.object({
  status: z.string(),
  document_id: z.string(),
  filename: z.string(),
  pages_processed: z.number().int().nonnegative(),
  chunks_stored: z.number().int().nonnegative(),
});

export type UploadResponse = z.infer<typeof uploadResponseSchema>;

export interface IndexedDocument {
  document_id: string;
  filename: string;
  pages_processed: number;
  chunks_stored: number;
  uploadedAt: string;
}