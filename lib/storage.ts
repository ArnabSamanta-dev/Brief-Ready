import type {
  ActivityEvent,
  DiffChange,
  ExtractedParameter,
  ParameterKey,
} from "@/types/brief";
import {
  generateClientQuestions,
  generateEditableBriefText,
  generateEmailDraft,
  type ClientQuestion,
} from "@/lib/brief-generators";
import { briefLogSchema } from "@/lib/schema";
import { verifyQuotesInText } from "@/lib/quote-verifier";

export const STORAGE_KEY = "briefready_saved_logs_v1";

export type ActivityEventType = "analyzed" | "edited" | "updated" | "saved";

export interface ProjectActivityEntry {
  id: string;
  timestamp: string;
  type: ActivityEventType;
  summary: string;
  changes?: DiffChange[];
}

export interface SavedBriefLog {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messageThread: string[];
  sourceText: string;
  parameters: ExtractedParameter[];
  editableBrief: string;
  questions: ClientQuestion[];
  emailDraft: {
    to: string;
    subject: string;
    body: string;
  };
  activityLog: ProjectActivityEntry[];
}

export function deriveBriefTitle(
  parameters: ReadonlyArray<ExtractedParameter>,
  messageThread: ReadonlyArray<string>
): string {
  const proj = parameters.find((p) => p.key === "projectName");
  if (proj?.status === "Confirmed" && proj.valueOrReason.trim()) {
    return proj.valueOrReason.trim().slice(0, 60);
  }
  const firstMsg = messageThread[0]?.trim();
  if (firstMsg) {
    const firstLine = firstMsg.split(/\r?\n/)[0].trim();
    return firstLine.length > 50 ? `${firstLine.slice(0, 47)}...` : firstLine;
  }
  return "Untitled Brief";
}

export function computeParameterDiff(
  previous: ReadonlyArray<ExtractedParameter>,
  next: ReadonlyArray<ExtractedParameter>
): DiffChange[] {
  const prevMap = new Map<ParameterKey, ExtractedParameter>(
    previous.map((p) => [p.key, p])
  );
  const changes: DiffChange[] = [];

  for (const item of next) {
    const prev = prevMap.get(item.key);
    if (!prev) {
      changes.push({
        key: item.key,
        label: item.label,
        nextStatus: item.status,
        nextValue: item.valueOrReason,
        changeType: "added",
      });
      continue;
    }

    const statusChanged = prev.status !== item.status;
    const valueChanged =
      prev.valueOrReason.trim() !== item.valueOrReason.trim() ||
      (prev.quote ?? "") !== (item.quote ?? "");

    if (statusChanged) {
      changes.push({
        key: item.key,
        label: item.label,
        previousStatus: prev.status,
        nextStatus: item.status,
        previousValue: prev.valueOrReason,
        nextValue: item.valueOrReason,
        changeType: "status_changed",
      });
    } else if (valueChanged) {
      changes.push({
        key: item.key,
        label: item.label,
        previousStatus: prev.status,
        nextStatus: item.status,
        previousValue: prev.valueOrReason,
        nextValue: item.valueOrReason,
        changeType: "updated",
      });
    }
  }

  return changes;
}

/**
 * Merges newly analyzed parameters from a client reply with existing parameters,
 * preserving developer-confirmed manual overrides if the reply did not mention them.
 */
export function mergeParametersAfterReply(
  previous: ReadonlyArray<ExtractedParameter>,
  incoming: ReadonlyArray<ExtractedParameter>,
  manuallyEditedKeys: ReadonlySet<ParameterKey>
): ExtractedParameter[] {
  const prevMap = new Map<ParameterKey, ExtractedParameter>(
    previous.map((p) => [p.key, p])
  );

  return incoming.map((nextParam) => {
    const prev = prevMap.get(nextParam.key);
    if (!prev) return nextParam;

    if (
      manuallyEditedKeys.has(nextParam.key) &&
      prev.status === "Confirmed" &&
      nextParam.status === "Missing"
    ) {
      return prev;
    }

    if (prev.status === "Confirmed" && nextParam.status === "Missing") {
      return prev;
    }

    return nextParam;
  });
}

export function loadSavedLogs(): SavedBriefLog[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as SavedBriefLog[];
  } catch {
    return [];
  }
}

export function saveLogToStorage(log: SavedBriefLog): SavedBriefLog[] {
  const existing = loadSavedLogs();
  const idx = existing.findIndex((item) => item.id === log.id);
  const next =
    idx >= 0
      ? existing.map((item) => (item.id === log.id ? log : item))
      : [log, ...existing];

  next.sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );

  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }
  return next;
}

export function deleteLogFromStorage(id: string): SavedBriefLog[] {
  const existing = loadSavedLogs();
  const next = existing.filter((item) => item.id !== id);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }
  return next;
}

export function serializeLogForExport(log: SavedBriefLog): string {
  const events: ActivityEvent[] = log.activityLog.map((entry) => ({
    id: entry.id,
    timestamp: entry.timestamp,
    actor: entry.type === "edited" ? "user" : "system",
    action:
      entry.type === "analyzed"
        ? "extract"
        : entry.type === "edited"
          ? "manual_edit"
          : "diff_applied",
    summary: entry.summary,
    ...(entry.changes ? { changes: entry.changes } : {}),
  }));

  const payload = {
    id: log.id,
    createdAt: log.createdAt,
    updatedAt: log.updatedAt,
    sourceText: log.sourceText,
    parameters: log.parameters,
    events,
    metadata: {
      team: "codeBlack",
      hackathon: "TryHacking Me Hackathon",
    },
    title: log.title,
    messageThread: log.messageThread,
    editableBrief: log.editableBrief,
    emailDraft: log.emailDraft,
    activityLog: log.activityLog,
  };

  return JSON.stringify(payload, null, 2);
}

export function importLogFromJson(
  rawJson: string
):
  | { ok: true; log: SavedBriefLog; logs: SavedBriefLog[] }
  | { ok: false; error: string } {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawJson);
  } catch {
    return {
      ok: false,
      error: "Invalid JSON file. Please select a valid BriefReady .json export.",
    };
  }

  const validated = briefLogSchema.safeParse(parsedJson);
  if (!validated.success) {
    const firstIssue = validated.error.issues[0];
    return {
      ok: false,
      error: `Invalid log schema${
        firstIssue ? ` (${firstIssue.path.join(".") || "root"}: ${firstIssue.message})` : ""
      }.`,
    };
  }

  const data = validated.data;
  const existing = loadSavedLogs();
  const idCollision = existing.some((item) => item.id === data.id);
  const safeId = idCollision
    ? `${data.id}_imported_${Date.now().toString(36)}`
    : data.id;

  const verifiedParams = verifyQuotesInText(data.sourceText, data.parameters);
  const thread =
    data.messageThread && data.messageThread.length > 0
      ? data.messageThread
      : data.sourceText.trim()
        ? [data.sourceText]
        : [];
  const questions = generateClientQuestions(verifiedParams);
  const generatedEmail = generateEmailDraft(verifiedParams, questions);

  const activityLog: ProjectActivityEntry[] =
    data.activityLog && data.activityLog.length > 0
      ? data.activityLog
      : data.events.map((evt) => ({
          id: evt.id,
          timestamp: evt.timestamp,
          type:
            evt.action === "extract"
              ? "analyzed"
              : evt.action === "manual_edit"
                ? "edited"
                : "updated",
          summary: evt.summary,
          ...(evt.changes ? { changes: evt.changes } : {}),
        }));

  const restoredLog: SavedBriefLog = {
    id: safeId,
    title: data.title?.trim() || deriveBriefTitle(verifiedParams, thread),
    createdAt: data.createdAt,
    updatedAt: new Date().toISOString(),
    messageThread: thread,
    sourceText: data.sourceText,
    parameters: verifiedParams,
    editableBrief:
      data.editableBrief ?? generateEditableBriefText(verifiedParams),
    questions,
    emailDraft: data.emailDraft ?? {
      to: generatedEmail.to,
      subject: generatedEmail.subject,
      body: generatedEmail.body,
    },
    activityLog,
  };

  const logs = saveLogToStorage(restoredLog);
  return { ok: true, log: restoredLog, logs };
}
