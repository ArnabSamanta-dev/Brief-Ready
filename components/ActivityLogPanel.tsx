"use client";

import type { ActivityEventType, ProjectActivityEntry } from "@/lib/storage";

interface ActivityLogPanelProps {
  entries: ReadonlyArray<ProjectActivityEntry>;
}

const EVENT_BADGE_CLASSES: Record<ActivityEventType, string> = {
  analyzed: "bg-indigo-100 text-indigo-800",
  edited: "bg-amber-100 text-amber-800",
  updated: "bg-emerald-100 text-emerald-800",
  saved: "bg-slate-200 text-slate-800",
};

export function ActivityLogPanel({ entries }: ActivityLogPanelProps) {
  return (
    <section
      aria-label="Project Activity Log"
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Activity Log ({entries.length})
          </h2>
          <p className="text-xs text-slate-500">
            Chronological history of analyses, replies, edits, and saves for
            this project.
          </p>
        </div>
      </div>

      {entries.length === 0 ? (
        <p className="mt-3 text-xs text-slate-400">
          No activity recorded yet. Analyze a client request or edit a parameter
          to start the log.
        </p>
      ) : (
        <ol className="mt-3 flex max-h-60 flex-col gap-2 overflow-y-auto pr-1">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                      EVENT_BADGE_CLASSES[entry.type]
                    }`}
                  >
                    {entry.type}
                  </span>
                  <span className="font-medium text-slate-900">
                    {entry.summary}
                  </span>
                </div>
                <time
                  dateTime={entry.timestamp}
                  className="text-[11px] text-slate-500"
                >
                  {new Date(entry.timestamp).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  })}
                </time>
              </div>

              {entry.changes && entry.changes.length > 0 && (
                <ul className="mt-1.5 flex flex-wrap gap-1.5">
                  {entry.changes.map((ch) => (
                    <li
                      key={`${entry.id}-${ch.key}`}
                      className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-700"
                    >
                      <span className="font-semibold">{ch.label}:</span>{" "}
                      {ch.previousStatus ? `${ch.previousStatus} → ` : ""}
                      <span className="font-semibold">{ch.nextStatus}</span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
