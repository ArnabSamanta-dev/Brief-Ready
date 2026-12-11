"use client";

import { useState } from "react";
import type { ClientQuestion, EmailDraft } from "@/lib/brief-generators";

async function copyText(
  text: string,
  onSuccess: () => void
): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    onSuccess();
  } catch {
    // Clipboard API may be blocked in insecure contexts; ignore silently.
  }
}

interface BriefFollowupSectionProps {
  editableBrief: string;
  onChangeBrief: (value: string) => void;
  onResetBrief: () => void;
}

export function BriefFollowupSection({
  editableBrief,
  onChangeBrief,
  onResetBrief,
}: BriefFollowupSectionProps) {
  const [copied, setCopied] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <section
      aria-label="Brief & Follow-up"
      className="flex flex-col gap-4 rounded-2xl border border-[#E0E7FF] bg-white p-6 shadow-sm lg:p-7"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2FF] text-indigo-600">
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-5 w-5"
            >
              <path d="M5.433 13.917l1.262-3.155A4 4 0 017.58 9.42l6.92-6.918a2.121 2.121 0 013 3l-6.92 6.918c-.383.383-.84.685-1.343.886l-3.154 1.262a.5.5 0 01-.65-.65z" />
              <path d="M3.5 5.75c0-.69.56-1.25 1.25-1.25H10A.75.75 0 0010 3H4.75A2.75 2.75 0 002 5.75v9.5A2.75 2.75 0 004.75 18h9.5A2.75 2.75 0 0017 15.25V10a.75.75 0 00-1.5 0v5.25c0 .69-.56 1.25-1.25 1.25h-9.5c-.69 0-1.25-.56-1.25-1.25v-9.5z" />
            </svg>
          </span>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              3. Brief &amp; Follow-up
            </h2>
            <p className="text-xs text-slate-500">
              Populated strictly from Confirmed items. Unresolved items default
              to &ldquo;To be confirmed&rdquo;.
            </p>
          </div>
        </div>

        {/* Sleek Compact Icon Toolbar */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-[#E0E7FF] bg-[#EEF2FF]/60 p-1">
          <button
            type="button"
            onClick={onResetBrief}
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-white"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-3.5 w-3.5 text-indigo-600"
            >
              <path
                fillRule="evenodd"
                d="M15.312 11.424a5.5 5.5 0 01-9.201 2.466l-.312-.311h2.433a.75.75 0 000-1.5H3.989a.75.75 0 00-.75.75v4.242a.75.75 0 001.5 0v-2.43l.31.31a7 7 0 0011.712-3.138.75.75 0 00-1.449-.39zm1.23-3.723a.75.75 0 00.219-.53V2.929a.75.75 0 00-1.5 0V5.36l-.31-.31A7 7 0 003.239 8.188a.75.75 0 101.448.389A5.5 5.5 0 0113.89 6.11l.311.31h-2.432a.75.75 0 000 1.5h4.243a.75.75 0 00.53-.219z"
                clipRule="evenodd"
              />
            </svg>
            Sync from Extracted
          </button>

          <button
            type="button"
            onClick={() =>
              copyText(editableBrief, () => {
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              })
            }
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-white"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-3.5 w-3.5 text-indigo-600"
            >
              <path d="M7 3.5A1.5 1.5 0 018.5 2h3.879a1.5 1.5 0 011.06.44l3.122 3.12A1.5 1.5 0 0117 6.622V12.5a1.5 1.5 0 01-1.5 1.5h-1v-3.379a3 3 0 00-.879-2.121L10.5 5.379A3 3 0 008.379 4.5H7v-1z" />
              <path d="M4.5 6A1.5 1.5 0 003 7.5v9A1.5 1.5 0 004.5 18h7a1.5 1.5 0 001.5-1.5v-5.879a1.5 1.5 0 00-.44-1.06L9.44 6.439A1.5 1.5 0 008.378 6H4.5z" />
            </svg>
            {copied ? "Copied!" : "Copy Brief"}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-3.5 w-3.5"
            >
              <path
                fillRule="evenodd"
                d="M5 2.75C5 1.784 5.784 1 6.75 1h6.5c.966 0 1.75.784 1.75 1.75v3.552c.377.046.752.097 1.126.153A2.212 2.212 0 0118 8.653v4.097A2.25 2.25 0 0115.75 15h-.241l.305 1.984A1.75 1.75 0 0114.084 19H5.915a1.75 1.75 0 01-1.73-2.016L4.492 15H4.25A2.25 2.25 0 012 12.75V8.653c0-1.082.775-2.034 1.874-2.198.374-.056.75-.107 1.126-.153V2.75zm1.5 0v3.379a49.716 49.716 0 017 0V2.75a.25.25 0 00-.25-.25h-6.5a.25.25 0 00-.25.25zm-1.158 14.5l.5-3.25h8.316l.5 3.25a.25.25 0 01-.247.288H5.59a.25.25 0 01-.248-.288z"
                clipRule="evenodd"
              />
            </svg>
            Export PDF / Print
          </button>
        </div>
      </div>

      <textarea
        aria-label="Editable Project Brief and Checklist"
        value={editableBrief}
        onChange={(e) => onChangeBrief(e.target.value)}
        rows={isExpanded ? 24 : 11}
        className="w-full resize-y rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 font-mono text-xs leading-relaxed text-slate-900 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
      />

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#E0E7FF] bg-[#EEF2FF] px-4 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-[#E0E7FF]"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="h-3.5 w-3.5"
          >
            {isExpanded ? (
              <path
                fillRule="evenodd"
                d="M14.77 12.79a.75.75 0 01-1.06-.02L10 8.832 6.29 12.77a.75.75 0 11-1.08-1.04l4.25-4.5a.75.75 0 011.08 0l4.25 4.5a.75.75 0 01-.02 1.06z"
                clipRule="evenodd"
              />
            ) : (
              <path
                fillRule="evenodd"
                d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                clipRule="evenodd"
              />
            )}
          </svg>
          {isExpanded ? "Compact View" : "Expand Editor"}
        </button>
      </div>
    </section>
  );
}

interface FollowUpQuestionsSectionProps {
  questions: ReadonlyArray<ClientQuestion>;
}

export function FollowUpQuestionsSection({
  questions,
}: FollowUpQuestionsSectionProps) {
  const [copied, setCopied] = useState(false);

  const questionsText =
    questions.length > 0
      ? questions
          .map(
            (q, i) =>
              `${i + 1}. [${q.label} - ${q.status}] ${q.question}\n   Reason: ${q.reason}`
          )
          .join("\n")
      : "No open questions — all 14 parameters are confirmed.";

  return (
    <section
      aria-label="Follow-up Questions"
      className="flex flex-col gap-5 rounded-2xl border border-[#E0E7FF] bg-white p-6 shadow-sm lg:p-7"
    >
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
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM8.94 6.94a.75.75 0 11-1.061-1.061 3 3 0 112.871 5.026v.345a.75.75 0 01-1.5 0v-.5c0-.72.57-1.172 1.081-1.287A1.5 1.5 0 108.94 6.94zM10 15a1 1 0 100-2 1 1 0 000 2z"
                clipRule="evenodd"
              />
            </svg>
          </span>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              4. Follow-up Questions ({questions.length})
            </h2>
            <p className="text-xs text-slate-500">
              Prioritized clarification questions for Unclear and Missing items.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            copyText(questionsText, () => {
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            })
          }
          className="rounded-full border border-[#E0E7FF] bg-[#EEF2FF] px-4 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-[#E0E7FF]"
        >
          {copied ? "Copied All!" : "Copy All Questions"}
        </button>
      </div>

      {questions.length > 0 ? (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
          {questions.map((q) => (
            <div
              key={q.key}
              className="flex flex-col justify-between gap-2.5 rounded-xl border border-[#E0E7FF] bg-[#EEF2FF]/45 p-4 text-xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">
                    #{q.priority} {q.label}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                      q.status === "Unclear"
                        ? "border-amber-200 bg-amber-100 text-amber-800"
                        : "border-rose-200 bg-rose-100 text-rose-800"
                    }`}
                  >
                    {q.status}
                  </span>
                </div>
                <p className="mt-2 text-sm font-medium leading-snug text-slate-900">
                  {q.question}
                </p>
              </div>
              <p className="rounded-lg border border-[#E0E7FF] bg-white/85 px-2.5 py-1.5 text-[11px] text-slate-600">
                <span className="font-semibold text-slate-700">Why: </span>
                {q.reason}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-medium text-emerald-800">
          All 14 parameters are confirmed. No follow-up questions needed.
        </div>
      )}
    </section>
  );
}

interface EmailDraftSectionProps {
  emailDraft: EmailDraft;
  isRevealed: boolean;
  recipientEmailOverride: string;
  clientNameOverride: string;
  onChangeRecipientEmail: (value: string) => void;
  onChangeClientName: (value: string) => void;
  onGenerateEmail: () => void;
  onChangeEmailBody: (value: string) => void;
}

export function EmailDraftSection({
  emailDraft,
  isRevealed,
  recipientEmailOverride,
  clientNameOverride,
  onChangeRecipientEmail,
  onChangeClientName,
  onGenerateEmail,
  onChangeEmailBody,
}: EmailDraftSectionProps) {
  const [copied, setCopied] = useState(false);

  const effectiveTo = recipientEmailOverride.trim() || emailDraft.to;
  const effectiveBody =
    clientNameOverride.trim() && emailDraft.body.includes("Hi [Client name],")
      ? emailDraft.body.replace(
          "Hi [Client name],",
          `Hi ${clientNameOverride.trim()},`
        )
      : emailDraft.body;

  const fullEmailText = `To: ${effectiveTo}\nSubject: ${emailDraft.subject}\n\n${effectiveBody}`;
  const mailtoTarget =
    effectiveTo === "[Client Email]" ? "" : encodeURIComponent(effectiveTo);
  const effectiveMailtoHref = `mailto:${mailtoTarget}?subject=${encodeURIComponent(
    emailDraft.subject
  )}&body=${encodeURIComponent(effectiveBody)}`;

  return (
    <section
      aria-label="Email Draft"
      className="flex flex-col gap-5 rounded-2xl border border-[#E0E7FF] bg-white p-6 shadow-sm lg:p-7"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2FF] text-indigo-600">
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-5 w-5"
            >
              <path d="M3 4a2 2 0 00-2 2v1.161l8.441 4.221a1.25 1.25 0 001.118 0L19 7.162V6a2 2 0 00-2-2H3z" />
              <path d="M19 8.839l-7.77 3.885a2.75 2.75 0 01-2.46 0L1 8.839V14a2 2 0 002 2h14a2 2 0 002-2V8.839z" />
            </svg>
          </span>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              5. Email Draft
            </h2>
            <p className="text-xs text-slate-500">
              Generate a client-ready confirmation &amp; clarification email on
              demand. Emails are never sent automatically.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onGenerateEmail}
          className="inline-flex shrink-0 items-center justify-center rounded-full bg-indigo-600 px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          {isRevealed ? "Regenerate Email" : "Generate Email"}
        </button>
      </div>

      {/* Balanced 2-Column Intro: Controls + Envelope Visual */}
      <div className="grid grid-cols-1 items-center gap-5 rounded-xl border border-[#E0E7FF] bg-gradient-to-r from-[#EEF2FF]/60 to-white p-4 lg:grid-cols-12">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-8">
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-700">
            Recipient Email (optional)
            <input
              type="email"
              value={recipientEmailOverride}
              onChange={(e) => onChangeRecipientEmail(e.target.value)}
              placeholder={
                emailDraft.to !== "[Client Email]"
                  ? emailDraft.to
                  : "client@company.com"
              }
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-700">
            Client Name (optional)
            <input
              type="text"
              value={clientNameOverride}
              onChange={(e) => onChangeClientName(e.target.value)}
              placeholder="e.g., Maya"
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none"
            />
          </label>
        </div>

        <div className="flex items-center gap-3 lg:col-span-4 lg:justify-end">
          <svg
            aria-hidden="true"
            viewBox="0 0 120 68"
            className="h-14 w-28 shrink-0"
            fill="none"
          >
            <rect
              x="6"
              y="10"
              width="108"
              height="52"
              rx="10"
              fill="#FFFFFF"
              stroke="#818CF8"
              strokeWidth="2"
            />
            <path
              d="M10 14L60 44L110 14"
              stroke="#6366F1"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="98" cy="16" r="10" fill="#10B981" />
            <path
              d="M94 16L97 19L103 13"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <p className="text-[11px] leading-snug text-slate-600">
            Includes confirmed scope items and your prioritized follow-up
            questions.
          </p>
        </div>
      </div>

      {isRevealed && (
        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4">
          <div className="flex flex-col gap-2 rounded-xl border border-[#E0E7FF] bg-[#EEF2FF]/45 p-4 text-xs">
            <div className="text-slate-700">
              <span className="font-semibold">To:</span> {effectiveTo}
            </div>
            <div className="text-slate-700">
              <span className="font-semibold">Subject:</span>{" "}
              {emailDraft.subject}
            </div>
            <textarea
              aria-label="Email Draft Body"
              value={effectiveBody}
              onChange={(e) => onChangeEmailBody(e.target.value)}
              rows={11}
              className="mt-1 w-full resize-y rounded-xl border border-slate-200 bg-white p-3.5 text-xs leading-relaxed text-slate-900 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() =>
                copyText(fullEmailText, () => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                })
              }
              className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-50"
            >
              {copied ? "Copied Email!" : "Copy Email"}
            </button>
            <a
              href={effectiveMailtoHref}
              className="inline-flex items-center justify-center rounded-full bg-slate-900 px-5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              Open in Email App
            </a>
          </div>
        </div>
      )}
    </section>
  );
}
