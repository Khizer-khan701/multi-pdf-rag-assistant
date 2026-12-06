import { apiClient, ApiError } from '../../../lib/apiClient';
import {
  ragAnswerResponseSchema,
  type QuestionRequest,
  type RAGAnswerResponse,
} from '../types';

export async function askQuestion(
  payload: QuestionRequest,
  signal?: AbortSignal
): Promise<RAGAnswerResponse> {
  const response = await apiClient.post('/api/v1/documents/ask', payload, {
    signal,
  });

  const parsed = ragAnswerResponseSchema.safeParse(response.data);
  if (!parsed.success) {
    console.error('Invalid RAG response schema:', parsed.error.issues);
    throw new ApiError('AI response format validation fail ho gayi.', 500);
  }

  return parsed.data;
}