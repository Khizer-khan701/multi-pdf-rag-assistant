import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, FileText, BookOpen, Copy, Check } from 'lucide-react';
import type { Citation } from '../types';

interface CitationDrawerProps {
  citation: Citation | null;
  onClose: () => void;
}

export function CitationDrawer({ citation, onClose }: CitationDrawerProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!citation) return;
    await navigator.clipboard.writeText(
      `"${citation.snippet}" — ${citation.source_file} (p. ${citation.page_number})`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      {citation && (
        <motion.aside
          initial={{ x: 380, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 380, opacity: 0 }}
          transition={{ type: 'spring', damping: 30, stiffness: 300 }}
          className="flex h-full w-96 shrink-0 flex-col border-l border-stone-200 bg-white shadow-xl shadow-stone-900/5"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-orange-700" />
              <h2 className="text-sm font-semibold text-stone-900">
                Source Verification
              </h2>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-1 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700"
              aria-label="Close source panel"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 space-y-5 overflow-y-auto p-5">
            <div className="rounded-xl border border-stone-200 bg-[#FAF9F6] p-4 space-y-3">
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-white p-2 text-orange-700 ring-1 ring-stone-200">
                  <FileText className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                    Source Document
                  </p>
                  <p className="mt-0.5 break-words text-sm font-semibold text-stone-900">
                    {citation.source_file}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-stone-200 pt-3">
                <span className="text-xs text-stone-500">Referenced Page</span>
                <span className="rounded-md bg-stone-900 px-2.5 py-0.5 text-xs font-semibold text-stone-50">
                  Page {citation.page_number}
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                  Verbatim Excerpt
                </span>
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-stone-500 hover:bg-stone-100 hover:text-stone-900"
                >
                  {copied ? (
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

              <blockquote className="rounded-xl border-l-3 border-orange-600 bg-orange-50/40 p-4">
                <p className="font-serif-display text-base leading-relaxed text-stone-800 italic">
                  "{citation.snippet || 'No excerpt snippet provided.'}"
                </p>
              </blockquote>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}