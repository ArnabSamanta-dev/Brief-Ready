"use client";

import { useState } from "react";
import { MAX_SOURCE_TEXT_LENGTH } from "@/lib/schema";
import { buildHighlightedSegments } from "@/lib/brief-generators";
import type { DiffChange, ExtractedParameter } from "@/types/brief";

interface ClientRequestColumnProps {
  sourceText: string;
  analyzedText: string;
  hasAnalyzed: boolean;
  messageThread: ReadonlyArray<string>;
  replyText: string;
  parameters: ReadonlyArray<ExtractedParameter>;
  lastDiffChanges: ReadonlyArray<DiffChange>;
  isAnalyzing: boolean;
  error: string | null;
  fallbackUsed: boolean;
  notice: string | null;
  onChangeText: (value: string) => void;
  onChangeReplyText: (value: string) => void;
  onAnalyze: () => void;
  onApplyReply: () => void;
  onLoadSample: () => void;
  onClear: () => void;
}

export function ClientRequestColumn({
  sourceText,
  analyzedText,
  hasAnalyzed,
  messageThread,
  replyText,
  parameters,
  lastDiffChanges,
  isAnalyzing,
  error,
  fallbackUsed,
  notice,
  onChangeText,
  onChangeReplyText,
  onAnalyze,
  onApplyReply,
  onLoadSample,
  onClear,
}: ClientRequestColumnProps) {
  const [showReplyBox, setShowReplyBox] = useState(false);

  const charCount = sourceText.length;
  const isOverLimit = charCount > MAX_SOURCE_TEXT_LENGTH;
  const isEmpty = sourceText.trim().length === 0;
  const replyTooLong = replyText.length > MAX_SOURCE_TEXT_LENGTH;
  const replyEmpty = replyText.trim().length === 0;
  const segments = buildHighlightedSegments(analyzedText, parameters);

  const confirmedQuotesCount = parameters.filter(
    (p) => p.quoteVerified && p.status === "Confirmed"
  ).length;
  const unclearQuotesCount = parameters.filter(
    (p) => p.quoteVerified && p.status === "Unclear"
  ).length;

  return (
    <section
      aria-label="Paste Client Request"
      className="flex flex-col gap-6 rounded-2xl border border-[#E0E7FF] bg-white p-6 shadow-sm lg:p-7"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2FF] text-indigo-600">
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-5 w-5"
            >
              <path
                fillRule="evenodd"
                d="M4.5 2A1.5 1.5 0 003 3.5v13A1.5 1.5 0 004.5 18h11a1.5 1.5 0 001.5-1.5V7.621a1.5 1.5 0 00-.44-1.06l-4.12-4.122A1.5 1.5 0 0011.378 2H4.5zm2.25 8.5a.75.75 0 000 1.5h6.5a.75.75 0 000-1.5h-6.5zm0 3a.75.75 0 000 1.5h6.5a.75.75 0 000-1.5h-6.5z"
                clipRule="evenodd"
              />
            </svg>
          </span>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              1. Paste Client Request
            </h2>
            <p className="text-xs text-slate-500">
              Plain text only — up to {MAX_SOURCE_TEXT_LENGTH.toLocaleString()}{" "}
              characters.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onLoadSample}
            className="rounded-full border border-[#E0E7FF] bg-[#EEF2FF] px-3.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-[#E0E7FF]"
          >
            Load Sample
          </button>
          <button
            type="button"
            onClick={() => {
              setShowReplyBox(false);
              onClear();
            }}
            className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Wide 2-Column Split inside Section 1 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Input & Actions */}
        <div className="flex flex-col gap-4 lg:col-span-7">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="client-request-input"
                className="font-medium text-slate-700"
              >
                Client Message / Notes
              </label>
              <span
                className={
                  isOverLimit
                    ? "font-semibold text-rose-600"
                    : "font-medium text-slate-500"
                }
              >
                {charCount.toLocaleString()} /{" "}
                {MAX_SOURCE_TEXT_LENGTH.toLocaleString()}
              </span>
            </div>
            <textarea
              id="client-request-input"
              value={sourceText}
              onChange={(e) => onChangeText(e.target.value)}
              rows={hasAnalyzed ? 7 : 9}
              placeholder="Paste the client's email, chat message, or project notes here..."
              className="w-full resize-y rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              <span className="font-semibold text-slate-700">Privacy:</span>{" "}
              Nothing is stored on a server and no accounts are required. Saved
              logs stay in your browser.
            </p>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {hasAnalyzed && (
                <button
                  type="button"
                  onClick={() => setShowReplyBox((prev) => !prev)}
                  className="inline-flex items-center justify-center rounded-full border border-[#E0E7FF] bg-[#EEF2FF] px-4 py-2.5 text-xs font-semibold text-indigo-700 transition hover:bg-[#E0E7FF]"
                >
                  {showReplyBox ? "Hide Reply" : "Update Info / Paste Reply"}
                </button>
              )}
              <button
                type="button"
                onClick={onAnalyze}
                disabled={isAnalyzing || isEmpty || isOverLimit}
                className="inline-flex items-center justify-center rounded-full bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {isAnalyzing ? "Analyzing Request..." : "Analyze Request"}
              </button>
            </div>
          </div>
        </div>

        {/* Right: Visual Workflow Card (before analysis) OR Inline Quote Highlights (after analysis) */}
        <div className="flex flex-col lg:col-span-5">
          {!hasAnalyzed ? (
            <div className="flex h-full flex-col justify-between gap-4 rounded-xl border border-[#E0E7FF] bg-gradient-to-br from-[#EEF2FF] via-[#F5F7FF] to-white p-5">
              <div className="space-y-2">
                <span className="inline-flex items-center rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-800">
                  How BriefReady Works
                </span>
                <h3 className="text-base font-bold text-slate-900">
                  Zero guesswork. Verbatim quote verification.
                </h3>
                <p className="text-xs leading-relaxed text-slate-600">
                  Every extracted detail is checked word-for-word against the
                  client&apos;s message. Vague phrases like &ldquo;ASAP&rdquo; or
                  &ldquo;modern&rdquo; are flagged for follow-up.
                </p>
              </div>

              <div className="flex items-center justify-center py-2">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 280 140"
                  className="h-36 w-full max-w-[280px]"
                  fill="none"
                >
                  <rect
                    x="8"
                    y="16"
                    width="96"
                    height="108"
                    rx="12"
                    fill="#FFFFFF"
                    stroke="#C7D2FE"
                    strokeWidth="2"
                  />
                  <rect x="20" y="34" width="60" height="7" rx="3.5" fill="#CBD5E1" />
                  <rect x="20" y="49" width="70" height="7" rx="3.5" fill="#FDE68A" />
                  <rect x="20" y="64" width="48" height="7" rx="3.5" fill="#CBD5E1" />
                  <rect x="20" y="79" width="66" height="7" rx="3.5" fill="#A7F3D0" />
                  <rect x="20" y="94" width="42" height="7" rx="3.5" fill="#FECDD3" />

                  <path
                    d="M114 70H154M154 70L144 60M154 70L144 80"
                    stroke="#4F46E5"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="134" cy="44" r="10" fill="#E0E7FF" />
                  <path
                    d="M130 44L133 47L139 41"
                    stroke="#4F46E5"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  <rect
                    x="166"
                    y="16"
                    width="106"
                    height="108"
                    rx="12"
                    fill="#FFFFFF"
                    stroke="#818CF8"
                    strokeWidth="2"
                  />
                  <circle cx="184" cy="38" r="6" fill="#10B981" />
                  <rect x="196" y="34" width="62" height="8" rx="4" fill="#4F46E5" />
                  <circle cx="184" cy="60" r="6" fill="#F59E0B" />
                  <rect x="196" y="56" width="52" height="8" rx="4" fill="#6366F1" />
                  <circle cx="184" cy="82" r="6" fill="#10B981" />
                  <rect x="196" y="78" width="60" height="8" rx="4" fill="#4F46E5" />
                  <rect x="180" y="100" width="76" height="10" rx="5" fill="#EEF2FF" />
                </svg>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/80 px-2 py-1.5 font-semibold text-emerald-800">
                  Quote-Verified
                </div>
                <div className="rounded-lg border border-amber-200 bg-amber-50/80 px-2 py-1.5 font-semibold text-amber-800">
                  Vague Flagged
                </div>
                <div className="rounded-lg border border-rose-200 bg-rose-50/80 px-2 py-1.5 font-semibold text-rose-800">
                  Gaps Listed
                </div>
              </div>
            </div>
          ) : (
            <div className="flex h-full flex-col gap-2.5 rounded-xl border border-[#E0E7FF] bg-[#EEF2FF]/45 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Inline Quote Highlights
                </h3>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 font-medium text-emerald-800">
                    {confirmedQuotesCount} Confirmed
                  </span>
                  <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-800">
                    {unclearQuotesCount} Unclear
                  </span>
                </div>
              </div>

              <div className="flex-1 whitespace-pre-wrap break-words rounded-xl border border-[#E0E7FF] bg-white p-3.5 text-sm leading-relaxed text-slate-800">
                {analyzedText ? (
                  segments.map((seg, idx) => {
                    if (seg.status === "Confirmed") {
                      return (
                        <mark
                          key={idx}
                          title={
                            seg.label ? `Confirmed: ${seg.label}` : "Confirmed"
                          }
                          className="rounded bg-emerald-100 px-1 py-0.5 text-emerald-950"
                        >
                          {seg.text}
                        </mark>
                      );
                    }
                    if (seg.status === "Unclear") {
                      return (
                        <mark
                          key={idx}
                          title={seg.label ? `Unclear: ${seg.label}` : "Unclear"}
                          className="rounded bg-amber-100 px-1 py-0.5 text-amber-950"
                        >
                          {seg.text}
                        </mark>
                      );
                    }
                    return <span key={idx}>{seg.text}</span>;
                  })
                ) : (
                  <span className="text-xs text-slate-400">
                    No analyzed text yet.
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Multi-turn Reply Box */}
      {showReplyBox && (
        <div className="flex flex-col gap-2.5 rounded-xl border border-[#E0E7FF] bg-[#EEF2FF]/60 p-4">
          <div className="flex items-center justify-between text-xs">
            <label
              htmlFor="client-reply-input"
              className="font-semibold text-indigo-950"
            >
              Paste Client Reply ({messageThread.length} message(s) in thread)
            </label>
            <span
              className={
                replyTooLong ? "font-semibold text-rose-600" : "text-slate-500"
              }
            >
              {replyText.length.toLocaleString()} /{" "}
              {MAX_SOURCE_TEXT_LENGTH.toLocaleString()}
            </span>
          </div>
          <textarea
            id="client-reply-input"
            value={replyText}
            onChange={(e) => onChangeReplyText(e.target.value)}
            rows={4}
            placeholder="Paste the client's follow-up reply here to update the brief and see what changed..."
            className="w-full resize-y rounded-lg border border-indigo-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none"
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                onApplyReply();
                setShowReplyBox(false);
              }}
              disabled={isAnalyzing || replyEmpty || replyTooLong}
              className="inline-flex items-center justify-center rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {isAnalyzing ? "Re-analyzing..." : "Apply Reply & Re-analyze"}
            </button>
          </div>
        </div>
      )}

      {/* What Changed Diff Banner */}
      {lastDiffChanges.length > 0 && (
        <div
          role="region"
          aria-label="What Changed"
          className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs"
        >
          <div className="font-semibold text-emerald-900">
            What Changed ({lastDiffChanges.length})
          </div>
          <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {lastDiffChanges.map((change) => {
              const currentParam = parameters.find((p) => p.key === change.key);
              return (
                <li
                  key={change.key}
                  className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-slate-800"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold">{change.label}:</span>
                    {change.previousStatus && (
                      <span className="text-slate-500">
                        {change.previousStatus} →
                      </span>
                    )}
                    <span className="font-semibold text-emerald-700">
                      {change.nextStatus}
                    </span>
                  </div>
                  {currentParam?.quote && (
                    <div className="mt-1 text-[11px] italic text-slate-600">
                      New quote: &ldquo;{currentParam.quote}&rdquo;
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800"
        >
          <span className="font-semibold">Error:</span> {error}
        </div>
      )}

      {fallbackUsed && notice && (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900"
        >
          <span className="font-semibold">Fallback Mode:</span> {notice}
        </div>
      )}
    </section>
  );
}
