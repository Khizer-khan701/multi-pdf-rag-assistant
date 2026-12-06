import { useState, useRef, useEffect, type FormEvent, type KeyboardEvent } from 'react';
import { motion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import {
  ArrowUp,
  Square,
  FileText,
  ShieldCheck,
  AlertTriangle,
  Copy,
  Check,
  Trash2,
  Sparkles,
} from 'lucide-react';
import { askQuestion } from '../api/chatApi';
import type { ChatMessage, Citation } from '../types';
import { ApiError } from '../../../lib/apiClient';
import { AppLogo } from '../../../components/ui/AppLogo';

interface ChatCanvasProps {
  selectedFile: string | null;
  onSelectCitation: (citation: Citation) => void;
  hasDocuments: boolean;
}

const STARTER_PROMPTS = [
  {
    title: 'Executive Summary',
    prompt: 'Provide a concise executive summary of the main concepts in these documents.',
  },
  {
    title: 'Key Definitions & Terms',
    prompt: 'List the most important definitions, rules, or core terms mentioned.',
  },
  {
    title: 'Critical Takeaways',
    prompt: 'What are the key takeaways or conclusions supported by the text?',
  },
];

export function ChatCanvas({
  selectedFile,
  onSelectCitation,
  hasDocuments,
}: ChatCanvasProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleCancel = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsLoading(false);
  };

  const executeQuery = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed || isLoading) return;

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: trimmed,
      filterUsed: selectedFile,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await askQuestion(
        {
          question: trimmed,
          filter_by_file: selectedFile,
        },
        controller.signal
      );

      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: response.answer,
          citations: response.citations,
          confidence: response.confidence,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
      ]);
    } catch (err) {
      if (err instanceof ApiError && err.status === 499) return;
      const errorText =
        err instanceof ApiError
          ? err.message
          : 'An error occurred while generating the answer. Please try again.';
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: errorText,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    executeQuery(input);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      executeQuery(input);
    }
  };

  const handleCopyAnswer = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <main className="flex h-full flex-1 flex-col bg-[#FAF9F6]">
      {/* Minimal Editorial Top Bar */}
      <header className="flex items-center justify-between border-b border-stone-200/80 bg-[#FAF9F6]/90 px-8 py-3.5 backdrop-blur-sm">
        <div className="flex items-center gap-2 text-xs text-stone-600">
          <span className="h-2 w-2 rounded-full bg-emerald-600" />
          <span>
            Scope:{' '}
            <strong className="font-semibold text-stone-900">
              {selectedFile ?? 'All Indexed Sources'}
            </strong>
          </span>
        </div>

        {messages.length > 0 && (
          <button
            onClick={() => setMessages([])}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-stone-500 transition-colors hover:bg-stone-200/60 hover:text-stone-900"
          >
            <Trash2 className="h-3.5 w-3.5" />
            New Session
          </button>
        )}
      </header>

      {/* Main Content Stream */}
      <div className="flex-1 overflow-y-auto px-6 py-8">
        {messages.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="mx-auto flex h-full max-w-2xl flex-col justify-center"
          >
            <div className="mb-6">
              <AppLogo size="lg" />
            </div>

            <h2 className="font-serif-display text-4xl font-medium tracking-tight text-stone-900">
              What would you like to verify?
            </h2>
            <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-stone-600">
              {hasDocuments
                ? 'Ask any question across your uploaded PDFs. Every claim is grounded in your documents with exact page citations.'
                : 'Upload your study notes, research papers, or company policies from the left panel to start a cited research session.'}
            </p>

            {/* Starter Prompt Cards */}
            {hasDocuments && (
              <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {STARTER_PROMPTS.map((item) => (
                  <button
                    key={item.title}
                    onClick={() => executeQuery(item.prompt)}
                    className="group flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-4 text-left transition-all hover:border-stone-400 hover:shadow-sm"
                  >
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-stone-900">
                      <Sparkles className="h-3.5 w-3.5 text-orange-700" />
                      {item.title}
                    </div>
                    <p className="text-xs leading-relaxed text-stone-500 group-hover:text-stone-700">
                      {item.prompt}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        ) : (
          <div className="mx-auto max-w-3xl space-y-8">
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                {msg.role === 'user' ? (
                  <div className="mb-2 flex items-baseline justify-between gap-4 border-b border-stone-200/80 pb-3">
                    <h3 className="font-serif-display text-2xl font-medium text-stone-900">
                      {msg.content}
                    </h3>
                    <span className="shrink-0 text-[11px] text-stone-400">
                      {msg.timestamp}
                    </span>
                  </div>
                ) : (
                  <div
                    className={`rounded-2xl border p-6 ${
                      msg.isError
                        ? 'border-red-200 bg-red-50 text-red-900'
                        : 'border-stone-200/90 bg-white shadow-xs'
                    }`}
                  >
                    {/* Card Header */}
                    {!msg.isError && (
                      <div className="mb-4 flex items-center justify-between border-b border-stone-100 pb-3">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                            Grounded Answer
                          </span>
                          {msg.confidence?.toLowerCase() === 'high' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200">
                              <ShieldCheck className="h-3 w-3" /> High Confidence
                            </span>
                          )}
                          {msg.confidence?.toLowerCase() === 'low' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-amber-200">
                              <AlertTriangle className="h-3 w-3" /> Low Confidence
                            </span>
                          )}
                        </div>

                        <button
                          onClick={() => handleCopyAnswer(msg.id, msg.content)}
                          className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-stone-500 hover:bg-stone-100 hover:text-stone-900"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                              <span className="text-emerald-700">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}

                    {/* Answer Prose */}
                    <div className="prose prose-stone prose-sm max-w-none leading-7 text-stone-800">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>

                    {/* Citations Footer */}
                    {msg.citations && msg.citations.length > 0 && (
                      <div className="mt-5 border-t border-stone-100 pt-4">
                        <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                          Verified Sources ({msg.citations.length})
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {msg.citations.map((cit, idx) => (
                            <button
                              key={`${cit.source_file}-${cit.page_number}-${idx}`}
                              onClick={() => onSelectCitation(cit)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-[#FAF9F6] px-2.5 py-1.5 text-xs font-medium text-stone-700 transition-all hover:border-orange-400 hover:bg-orange-50/50 hover:text-stone-900"
                            >
                              <span className="flex h-4 w-4 items-center justify-center rounded bg-stone-900 text-[10px] font-semibold text-white">
                                {idx + 1}
                              </span>
                              <FileText className="h-3.5 w-3.5 text-stone-400" />
                              <span className="max-w-[160px] truncate">
                                {cit.source_file}
                              </span>
                              <span className="text-[11px] font-semibold text-orange-700">
                                p. {cit.page_number}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            ))}

            {isLoading && (
              <div className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-white px-5 py-4 text-xs text-stone-500 shadow-xs">
                <div className="flex gap-1">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-stone-400 [animation-delay:-0.3s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-stone-400 [animation-delay:-0.15s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-stone-400" />
                </div>
                <span>Reading passages and verifying citations...</span>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Editorial Floating Composer */}
      <div className="px-6 pb-5 pt-2">
        <form
          onSubmit={handleSubmit}
          className="mx-auto max-w-3xl rounded-2xl border border-stone-300 bg-white p-2.5 shadow-sm transition-all focus-within:border-stone-500 focus-within:shadow-md"
        >
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              selectedFile
                ? `Ask a question about ${selectedFile}...`
                : 'Ask a question across your documents...'
            }
            disabled={isLoading}
            className="max-h-36 w-full resize-none bg-transparent px-2.5 py-1.5 text-sm text-stone-900 placeholder-stone-400 focus:outline-none disabled:opacity-60"
          />

          <div className="mt-1.5 flex items-center justify-between px-1.5">
            <span className="text-[11px] text-stone-400">
              Press <kbd className="rounded bg-stone-100 px-1 py-0.5 font-sans text-stone-600">Enter</kbd> to send
            </span>

            {isLoading ? (
              <button
                type="button"
                onClick={handleCancel}
                className="flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-100"
              >
                <Square className="h-3 w-3 fill-current" />
                Stop
              </button>
            ) : (
              <button
                type="submit"
                disabled={input.trim().length < 3}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-stone-900 text-white transition-colors hover:bg-orange-700 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-400"
                aria-label="Send question"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
            )}
          </div>
        </form>
      </div>
    </main>
  );
}