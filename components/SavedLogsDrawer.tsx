"use client";

import { useRef, useState } from "react";
import {
  importLogFromJson,
  serializeLogForExport,
  type SavedBriefLog,
} from "@/lib/storage";

interface SavedLogsDrawerProps {
  isOpen: boolean;
  logs: ReadonlyArray<SavedBriefLog>;
  activeLogId: string;
  onClose: () => void;
  onSelectLog: (log: SavedBriefLog) => void;
  onDeleteLog: (id: string) => void;
  onNewBrief: () => void;
  onExportActiveLog: () => void;
  onImportedLogs: (logs: SavedBriefLog[], importedLog: SavedBriefLog) => void;
}

function downloadJsonFile(filename: string, content: string) {
  const blob = new Blob([content], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function SavedLogsDrawer({
  isOpen,
  logs,
  activeLogId,
  onClose,
  onSelectLog,
  onDeleteLog,
  onNewBrief,
  onExportActiveLog,
  onImportedLogs,
}: SavedLogsDrawerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importStatus, setImportStatus] = useState<{
    kind: "success" | "error";
    message: string;
  } | null>(null);

  if (!isOpen) return null;

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const result = importLogFromJson(text);
      if (!result.ok) {
        setImportStatus({ kind: "error", message: result.error });
        return;
      }
      onImportedLogs(result.logs, result.log);
      setImportStatus({
        kind: "success",
        message: `Imported "${result.log.title}" into browser Saved Logs.`,
      });
    } catch {
      setImportStatus({
        kind: "error",
        message: "Unable to read the selected file.",
      });
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px] print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Saved Brief Logs"
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Saved Brief Logs ({logs.length})
            </h2>
            <p className="text-xs text-slate-500">Browser-only persistence</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onNewBrief();
                onClose();
              }}
              className="rounded-md bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              + New Brief
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Close
            </button>
          </div>
        </div>

        <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
          <span className="font-semibold text-slate-800">Privacy:</span> Saved
          logs stay strictly in your browser&apos;s{" "}
          <code className="font-mono text-slate-800">localStorage</code>.
          Nothing is stored on a server.
        </div>

        {/* JSON Export / Import Toolbar */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-4 py-2.5">
          <button
            type="button"
            onClick={onExportActiveLog}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            Export Log (JSON)
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            Import Log (JSON)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Import Log JSON file"
          />
        </div>

        {importStatus && (
          <div
            role={importStatus.kind === "error" ? "alert" : "status"}
            className={`mx-4 mt-3 rounded-lg border px-3 py-2 text-xs ${
              importStatus.kind === "error"
                ? "border-rose-200 bg-rose-50 text-rose-800"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
          >
            {importStatus.message}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4">
          {logs.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
              No saved logs yet. Click <strong>Save this log</strong> in the
              workspace header or <strong>Import Log (JSON)</strong> above.
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {logs.map((log) => {
                const isActive = log.id === activeLogId;
                const confirmedCount = log.parameters.filter(
                  (p) => p.status === "Confirmed"
                ).length;

                return (
                  <div
                    key={log.id}
                    className={`rounded-lg border p-3 transition ${
                      isActive
                        ? "border-indigo-300 bg-indigo-50/50"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectLog(log);
                          onClose();
                        }}
                        className="flex-1 text-left"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900">
                            {log.title}
                          </span>
                          {isActive && (
                            <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-800">
                              Active
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500">
                          <span>{confirmedCount}/14 confirmed</span>
                          <span>{log.messageThread.length} message(s)</span>
                          <span>
                            Updated {new Date(log.updatedAt).toLocaleString()}
                          </span>
                        </div>
                      </button>

                      <div className="flex shrink-0 flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            const safeName =
                              log.title
                                .toLowerCase()
                                .replace(/[^a-z0-9]+/g, "-")
                                .replace(/^-|-$/g, "") || "briefready-log";
                            downloadJsonFile(
                              `${safeName}.json`,
                              serializeLogForExport(log)
                            );
                          }}
                          className="rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Export JSON
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteLog(log.id)}
                          className="rounded border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-100"
                        >
                          Delete log
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
