"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  PARAMETER_DEFINITIONS,
  type DiffChange,
  type ExtractedParameter,
  type ParameterKey,
  type ParameterStatus,
} from "@/types/brief";
import {
  generateClientQuestions,
  generateEditableBriefText,
  generateEmailDraft,
} from "@/lib/brief-generators";
import {
  analyzeBriefResponseSchema,
  MAX_SOURCE_TEXT_LENGTH,
  type AnalyzeBriefResponse,
} from "@/lib/schema";
import {
  computeParameterDiff,
  deleteLogFromStorage,
  deriveBriefTitle,
  loadSavedLogs,
  mergeParametersAfterReply,
  saveLogToStorage,
  serializeLogForExport,
  type ActivityEventType,
  type ProjectActivityEntry,
  type SavedBriefLog,
} from "@/lib/storage";
import { ClientRequestColumn } from "@/components/ClientRequestColumn";
import { ExtractedBriefColumn } from "@/components/ExtractedBriefColumn";
import {
  BriefFollowupSection,
  EmailDraftSection,
  FollowUpQuestionsSection,
} from "@/components/BriefOutputColumn";
import { SavedLogsDrawer } from "@/components/SavedLogsDrawer";

const SAMPLE_CLIENT_REQUEST = `Hi there, I'm Maya (maya@acmestudio.co) from Acme Studio.
We need a modern, clean, simple website for our design studio ASAP.
Around 5 pages (Home, Work, About, Contact, etc.) with a nice portfolio gallery.
Budget is around $2,500 and we want to launch soon.`;

function createInitialParameters(): ExtractedParameter[] {
  return PARAMETER_DEFINITIONS.map((def) => ({
    key: def.key,
    label: def.label,
    status: "Missing",
    valueOrReason: "To be confirmed",
    quote: null,
    quoteVerified: false,
  }));
}

function createId(prefix: string): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export default function HomePage() {
  const [activeLogId, setActiveLogId] = useState<string>("");
  const [createdAt, setCreatedAt] = useState<string>("");

  const [hasAnalyzed, setHasAnalyzed] = useState<boolean>(false);
  const [sourceText, setSourceText] = useState<string>("");
  const [analyzedText, setAnalyzedText] = useState<string>("");
  const [messageThread, setMessageThread] = useState<string[]>([]);
  const [replyText, setReplyText] = useState<string>("");
  const [parameters, setParameters] = useState<ExtractedParameter[]>(
    createInitialParameters
  );
  const [manuallyEditedKeys, setManuallyEditedKeys] = useState<
    Set<ParameterKey>
  >(() => new Set());
  const [lastDiffChanges, setLastDiffChanges] = useState<DiffChange[]>([]);

  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [fallbackUsed, setFallbackUsed] = useState<boolean>(false);
  const [modelUsed, setModelUsed] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const analysisCacheRef = useRef<Map<string, AnalyzeBriefResponse>>(new Map());

  const [editableBrief, setEditableBrief] = useState<string>(() =>
    generateEditableBriefText(createInitialParameters())
  );
  const [briefManuallyEdited, setBriefManuallyEdited] =
    useState<boolean>(false);

  const [isEmailGenerated, setIsEmailGenerated] = useState<boolean>(false);
  const [customEmailBody, setCustomEmailBody] = useState<string | null>(null);
  const [recipientEmailOverride, setRecipientEmailOverride] =
    useState<string>("");
  const [clientNameOverride, setClientNameOverride] = useState<string>("");

  const [activityLog, setActivityLog] = useState<ProjectActivityEntry[]>([]);
  const [savedLogs, setSavedLogs] = useState<SavedBriefLog[]>([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      setSavedLogs(loadSavedLogs());
    });
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  const questions = useMemo(
    () => generateClientQuestions(parameters),
    [parameters]
  );

  const generatedEmail = useMemo(
    () => generateEmailDraft(parameters, questions),
    [parameters, questions]
  );

  const activeEmailDraft = useMemo(
    () => ({
      ...generatedEmail,
      body: customEmailBody ?? generatedEmail.body,
      mailtoHref: `mailto:${
        generatedEmail.to === "[Client Email]"
          ? ""
          : encodeURIComponent(generatedEmail.to)
      }?subject=${encodeURIComponent(
        generatedEmail.subject
      )}&body=${encodeURIComponent(customEmailBody ?? generatedEmail.body)}`,
    }),
    [generatedEmail, customEmailBody]
  );

  function appendActivity(
    type: ActivityEventType,
    summary: string,
    changes?: DiffChange[]
  ) {
    const entry: ProjectActivityEntry = {
      id: createId("evt"),
      timestamp: new Date().toISOString(),
      type,
      summary,
      ...(changes && changes.length > 0 ? { changes } : {}),
    };
    setActivityLog((prev) => [entry, ...prev]);
    return entry;
  }

  async function runAnalyzeRequest(textToAnalyze: string) {
    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sourceText: textToAnalyze }),
    });

    const payload: unknown = await response.json();

    if (!response.ok) {
      const message =
        payload &&
        typeof payload === "object" &&
        "error" in payload &&
        typeof (payload as { error: unknown }).error === "string"
          ? (payload as { error: string }).error
          : "Failed to analyze client request.";
      throw new Error(message);
    }

    const parsed = analyzeBriefResponseSchema.safeParse(payload);
    if (!parsed.success) {
      throw new Error(
        "Received an unexpected response format from /api/analyze."
      );
    }
    return parsed.data;
  }

  async function handleAnalyze() {
    setError(null);
    setLastDiffChanges([]);

    const cacheKey = sourceText.trim();
    const cached = analysisCacheRef.current.get(cacheKey);
    if (cached) {
      const nextParams = cached.brief.parameters;
      setHasAnalyzed(true);
      setParameters(nextParams);
      setAnalyzedText(sourceText);
      setMessageThread([sourceText]);
      setManuallyEditedKeys(new Set());
      setFallbackUsed(cached.fallbackUsed);
      setModelUsed(cached.modelUsed);
      setNotice(cached.notice);
      if (!briefManuallyEdited) {
        setEditableBrief(generateEditableBriefText(nextParams));
      }
      setCustomEmailBody(null);
      setIsEmailGenerated(false);
      return;
    }

    setIsAnalyzing(true);

    try {
      const data = await runAnalyzeRequest(sourceText);
      analysisCacheRef.current.set(cacheKey, data);
      const nextParams = data.brief.parameters;

      setHasAnalyzed(true);
      setParameters(nextParams);
      setAnalyzedText(sourceText);
      setMessageThread([sourceText]);
      setManuallyEditedKeys(new Set());
      setFallbackUsed(data.fallbackUsed);
      setModelUsed(data.modelUsed);
      setNotice(data.notice);

      if (!briefManuallyEdited) {
        setEditableBrief(generateEditableBriefText(nextParams));
      }
      setCustomEmailBody(null);
      setIsEmailGenerated(false);

      const confirmedCount = nextParams.filter(
        (p) => p.status === "Confirmed"
      ).length;
      appendActivity(
        "analyzed",
        `Analyzed initial client request (${confirmedCount}/14 confirmed${
          data.fallbackUsed ? ", fallback mode" : ""
        }).`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Network error while contacting /api/analyze."
      );
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function handleApplyReply() {
    const trimmedReply = replyText.trim();
    if (!trimmedReply) return;

    setError(null);
    setIsAnalyzing(true);

    const updatedThread = [...messageThread, trimmedReply];
    const combinedText = updatedThread.join("\n\n--- Client Reply ---\n\n");
    const textForApi =
      combinedText.length <= MAX_SOURCE_TEXT_LENGTH
        ? combinedText
        : trimmedReply;

    try {
      const data = await runAnalyzeRequest(textForApi);
      const mergedParams = mergeParametersAfterReply(
        parameters,
        data.brief.parameters,
        manuallyEditedKeys
      );
      const diff = computeParameterDiff(parameters, mergedParams);

      setHasAnalyzed(true);
      setParameters(mergedParams);
      setMessageThread(updatedThread);
      setSourceText(combinedText);
      setAnalyzedText(textForApi);
      setReplyText("");
      setLastDiffChanges(diff);
      setFallbackUsed(data.fallbackUsed);
      setModelUsed(data.modelUsed);
      setNotice(data.notice);

      if (!briefManuallyEdited) {
        setEditableBrief(generateEditableBriefText(mergedParams));
      }
      setCustomEmailBody(null);

      appendActivity(
        "updated",
        diff.length > 0
          ? `Applied client reply (${diff.length} parameter change(s)).`
          : "Applied client reply (no parameter changes detected).",
        diff
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Network error while re-analyzing client reply."
      );
    } finally {
      setIsAnalyzing(false);
    }
  }

  function handleUpdateParameter(
    key: ParameterKey,
    nextStatus: ParameterStatus,
    nextValueOrReason: string
  ) {
    const prevParam = parameters.find((p) => p.key === key);
    const updated = parameters.map((param) => {
      if (param.key !== key) return param;
      return {
        ...param,
        status: nextStatus,
        valueOrReason: nextValueOrReason,
      };
    });

    setParameters(updated);
    setManuallyEditedKeys((prev) => new Set(prev).add(key));
    if (!briefManuallyEdited) {
      setEditableBrief(generateEditableBriefText(updated));
    }

    if (prevParam) {
      const diff = computeParameterDiff([prevParam], [
        updated.find((p) => p.key === key)!,
      ]);
      appendActivity(
        "edited",
        `Manually edited ${prevParam.label} (${prevParam.status} → ${nextStatus}).`,
        diff
      );
    }
  }

  function handleSaveLog() {
    const now = new Date().toISOString();
    const savedEntry = appendActivity(
      "saved",
      "Saved project brief log to browser localStorage."
    );
    const updatedActivity = [savedEntry, ...activityLog];

    const thread =
      messageThread.length > 0
        ? messageThread
        : sourceText.trim()
          ? [sourceText]
          : [];

    const logId = activeLogId || createId("brief");
    const logCreatedAt = createdAt || now;
    if (!activeLogId) setActiveLogId(logId);
    if (!createdAt) setCreatedAt(logCreatedAt);

    const log: SavedBriefLog = {
      id: logId,
      title: deriveBriefTitle(parameters, thread),
      createdAt: logCreatedAt,
      updatedAt: now,
      messageThread: thread,
      sourceText,
      parameters,
      editableBrief,
      questions,
      emailDraft: {
        to: activeEmailDraft.to,
        subject: activeEmailDraft.subject,
        body: activeEmailDraft.body,
      },
      activityLog: updatedActivity,
    };

    const nextLogs = saveLogToStorage(log);
    setSavedLogs(nextLogs);
    setSaveFeedback("Saved!");
    setTimeout(() => setSaveFeedback(null), 2000);
  }

  function handleExportActiveLog() {
    const now = new Date().toISOString();
    const thread =
      messageThread.length > 0
        ? messageThread
        : sourceText.trim()
          ? [sourceText]
          : [];
    const title = deriveBriefTitle(parameters, thread);
    const snapshot: SavedBriefLog = {
      id: activeLogId || createId("brief"),
      title,
      createdAt: createdAt || now,
      updatedAt: now,
      messageThread: thread,
      sourceText,
      parameters,
      editableBrief,
      questions,
      emailDraft: {
        to: activeEmailDraft.to,
        subject: activeEmailDraft.subject,
        body: activeEmailDraft.body,
      },
      activityLog,
    };

    const json = serializeLogForExport(snapshot);
    const safeName =
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "briefready-log";
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${safeName}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function handleSelectLog(log: SavedBriefLog) {
    setActiveLogId(log.id);
    setCreatedAt(log.createdAt);
    setHasAnalyzed(true);
    setMessageThread(log.messageThread);
    setSourceText(log.sourceText);
    setAnalyzedText(log.sourceText);
    setParameters(log.parameters);
    setEditableBrief(log.editableBrief);
    setBriefManuallyEdited(true);
    setCustomEmailBody(log.emailDraft.body);
    setIsEmailGenerated(false);
    setRecipientEmailOverride("");
    setClientNameOverride("");
    setActivityLog(log.activityLog);
    setLastDiffChanges([]);
    setManuallyEditedKeys(new Set());
    setError(null);
    setFallbackUsed(false);
    setModelUsed(null);
    setNotice(null);
    setReplyText("");
  }

  function handleDeleteLog(id: string) {
    const nextLogs = deleteLogFromStorage(id);
    setSavedLogs(nextLogs);
    if (id === activeLogId) {
      handleNewBrief();
    }
  }

  function handleNewBrief() {
    const fresh = createInitialParameters();
    setActiveLogId("");
    setCreatedAt("");
    setHasAnalyzed(false);
    setSourceText("");
    setAnalyzedText("");
    setMessageThread([]);
    setReplyText("");
    setParameters(fresh);
    setManuallyEditedKeys(new Set());
    setLastDiffChanges([]);
    setError(null);
    setFallbackUsed(false);
    setModelUsed(null);
    setNotice(null);
    setEditableBrief(generateEditableBriefText(fresh));
    setBriefManuallyEdited(false);
    setIsEmailGenerated(false);
    setCustomEmailBody(null);
    setRecipientEmailOverride("");
    setClientNameOverride("");
    setActivityLog([]);
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 print:bg-white">
      {/* Standalone Product Header */}
      <header className="sticky top-0 z-30 border-b border-[#E0E7FF] bg-white/95 backdrop-blur-sm print:hidden">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12.75L11.25 15 15 9.75M6 4.5h9.75L19.5 8.25V19.5a1.5 1.5 0 01-1.5 1.5H6a1.5 1.5 0 01-1.5-1.5V6A1.5 1.5 0 016 4.5z"
                />
              </svg>
            </span>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">
                BriefReady
              </h1>
              <p className="text-xs text-slate-500">
                Turn vague client requests into clear, quote-verified project
                briefs.
              </p>
            </div>
          </div>

          {/* Upgraded Pill / Icon Action Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSaveLog}
              className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="h-3.5 w-3.5"
              >
                <path d="M10.75 2.75a.75.75 0 00-1.5 0v8.614L6.295 8.235a.75.75 0 10-1.09 1.03l4.25 4.5a.75.75 0 001.09 0l4.25-4.5a.75.75 0 00-1.09-1.03l-2.955 3.129V2.75z" />
                <path d="M3.5 12.75a.75.75 0 00-1.5 0v2.5A2.75 2.75 0 004.75 18h10.5A2.75 2.75 0 0018 15.25v-2.5a.75.75 0 00-1.5 0v2.5c0 .69-.56 1.25-1.25 1.25H4.75c-.69 0-1.25-.56-1.25-1.25v-2.5z" />
              </svg>
              {saveFeedback ?? "Save Log"}
            </button>

            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E0E7FF] bg-[#EEF2FF] px-3.5 py-1.5 text-xs font-semibold text-indigo-800 transition hover:bg-[#E0E7FF]"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="h-3.5 w-3.5 text-indigo-600"
              >
                <path d="M3.75 3A1.75 1.75 0 002 4.75v10.5c0 .966.784 1.75 1.75 1.75h12.5A1.75 1.75 0 0018 15.25v-8.5A1.75 1.75 0 0016.25 5h-4.836a.25.25 0 01-.177-.073L9.823 3.513A1.75 1.75 0 008.586 3H3.75z" />
              </svg>
              Saved Logs
              <span className="rounded-full bg-indigo-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                {savedLogs.length}
              </span>
            </button>

            <button
              type="button"
              onClick={handleNewBrief}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="h-3.5 w-3.5 text-slate-500"
              >
                <path d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z" />
              </svg>
              New Brief
            </button>
          </div>
        </div>
      </header>

      {/* Single-Column Centered Vertical Flow */}
      <main className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8 print:hidden">
        <ClientRequestColumn
          sourceText={sourceText}
          analyzedText={analyzedText}
          hasAnalyzed={hasAnalyzed}
          messageThread={messageThread}
          replyText={replyText}
          parameters={parameters}
          lastDiffChanges={lastDiffChanges}
          isAnalyzing={isAnalyzing}
          error={error}
          fallbackUsed={fallbackUsed}
          notice={notice}
          onChangeText={setSourceText}
          onChangeReplyText={setReplyText}
          onAnalyze={handleAnalyze}
          onApplyReply={handleApplyReply}
          onLoadSample={() => {
            setSourceText(SAMPLE_CLIENT_REQUEST);
            setError(null);
          }}
          onClear={handleNewBrief}
        />

        {hasAnalyzed && (
          <>
            <ExtractedBriefColumn
              parameters={parameters}
              modelUsed={modelUsed}
              onUpdateParameter={handleUpdateParameter}
            />

            <BriefFollowupSection
              editableBrief={editableBrief}
              onChangeBrief={(val) => {
                setEditableBrief(val);
                setBriefManuallyEdited(true);
              }}
              onResetBrief={() => {
                setEditableBrief(generateEditableBriefText(parameters));
                setBriefManuallyEdited(false);
              }}
            />

            <FollowUpQuestionsSection questions={questions} />

            <EmailDraftSection
              emailDraft={activeEmailDraft}
              isRevealed={isEmailGenerated}
              recipientEmailOverride={recipientEmailOverride}
              clientNameOverride={clientNameOverride}
              onChangeRecipientEmail={setRecipientEmailOverride}
              onChangeClientName={setClientNameOverride}
              onGenerateEmail={() => {
                setCustomEmailBody(null);
                setIsEmailGenerated(true);
              }}
              onChangeEmailBody={setCustomEmailBody}
            />
          </>
        )}
      </main>

      <SavedLogsDrawer
        isOpen={isDrawerOpen}
        logs={savedLogs}
        activeLogId={activeLogId}
        onClose={() => setIsDrawerOpen(false)}
        onSelectLog={handleSelectLog}
        onDeleteLog={handleDeleteLog}
        onNewBrief={handleNewBrief}
        onExportActiveLog={handleExportActiveLog}
        onImportedLogs={(nextLogs, importedLog) => {
          setSavedLogs(nextLogs);
          handleSelectLog(importedLog);
        }}
      />

      {/* Dedicated Printable / PDF Brief Layout */}
      <article className="hidden print:block print:p-0 print:text-slate-900">
        <div className="border-b border-slate-300 pb-3">
          <h1 className="text-2xl font-bold">BriefReady — Project Brief</h1>
          <p className="mt-1 text-xs text-slate-600">
            Quote-verified project brief &amp; open clarification checklist
          </p>
        </div>

        <section className="mt-4">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700">
            Project Brief &amp; Checklist
          </h2>
          <pre className="mt-2 whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-900">
            {editableBrief}
          </pre>
        </section>

        {questions.length > 0 && (
          <section className="mt-6">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700">
              Follow-up Questions ({questions.length})
            </h2>
            <ol className="mt-2 list-decimal space-y-2 pl-5 text-xs">
              {questions.map((q) => (
                <li key={q.key}>
                  <span className="font-semibold">
                    [{q.label} — {q.status}]
                  </span>{" "}
                  {q.question}
                  <div className="text-slate-600">Reason: {q.reason}</div>
                </li>
              ))}
            </ol>
          </section>
        )}
      </article>
    </div>
  );
}
