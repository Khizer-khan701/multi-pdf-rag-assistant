import { z } from 'zod';

export const citationSchema = z.object({
  source_file: z.string().default('Unknown'),
  page_number: z.coerce.number().int().nonnegative().default(1),
  snippet: z.string().nullable().optional().transform((v) => v ?? ''),
});

export const ragAnswerResponseSchema = z.object({
  answer: z.string(),
  citations: z.array(citationSchema).nullable().optional().transform((v) => v ?? []),
  confidence: z.string().nullable().optional().transform((v) => v ?? 'medium'),
});