"use client";

import { useState } from "react";
import type {
  ExtractedParameter,
  ParameterKey,
  ParameterStatus,
} from "@/types/brief";

export type FilterOption = "All" | ParameterStatus;

interface ExtractedBriefColumnProps {
  parameters: ReadonlyArray<ExtractedParameter>;
  modelUsed?: string | null;
  onUpdateParameter: (
    key: ParameterKey,
    nextStatus: ParameterStatus,
    nextValueOrReason: string
  ) => void;
}

function formatEngineBadge(modelUsed: string | null | undefined): {
  label: string;
  classes: string;
} | null {
  if (!modelUsed) return null;
  if (modelUsed === "gemini-4-hydrogen") {
    return {
      label: "Gemini 4 Hydrogen",
      classes: "border-indigo-200 bg-[#EEF2FF] text-indigo-800",
    };
  }
  if (modelUsed === "rules-fallback") {
    return {
      label: "Rules Fallback",
      classes: "border-amber-200 bg-amber-50 text-amber-800",
    };
  }
  if (modelUsed === "gemini-3.1-flash-lite") {
    return {
      label: "Gemini 3.1 Flash Lite (Backup)",
      classes: "border-sky-200 bg-sky-50 text-sky-800",
    };
  }
  return {
    label: `${modelUsed} (Backup)`,
    classes: "border-sky-200 bg-sky-50 text-sky-800",
  };
}

const STATUS_BADGE_CLASSES: Record<ParameterStatus, string> = {
  Confirmed: "bg-emerald-100 text-emerald-800 border-emerald-200",
  Unclear: "bg-amber-100 text-amber-800 border-amber-200",
  Missing: "bg-rose-100 text-rose-800 border-rose-200",
};

export function ExtractedBriefColumn({
  parameters,
  modelUsed,
  onUpdateParameter,
}: ExtractedBriefColumnProps) {
  const engineBadge = formatEngineBadge(modelUsed);
  const [filter, setFilter] = useState<FilterOption>("All");
  const [editingKey, setEditingKey] = useState<ParameterKey | null>(null);
  const [draftStatus, setDraftStatus] = useState<ParameterStatus>("Missing");
  const [draftValue, setDraftValue] = useState<string>("");

  const total = parameters.length || 14;
  const counts = {
    Confirmed: parameters.filter((p) => p.status === "Confirmed").length,
    Unclear: parameters.filter((p) => p.status === "Unclear").length,
    Missing: parameters.filter((p) => p.status === "Missing").length,
  };

  const confirmedPct = Math.round((counts.Confirmed / total) * 100);
  const unclearPct = Math.round((counts.Unclear / total) * 100);
  const missingPct = Math.max(0, 100 - confirmedPct - unclearPct);

  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const confirmedArc = (counts.Confirmed / total) * circumference;
  const unclearArc = (counts.Unclear / total) * circumference;

  const filtered =
    filter === "All"
      ? parameters
      : parameters.filter((p) => p.status === filter);

  function startEdit(param: ExtractedParameter) {
    setEditingKey(param.key);
    setDraftStatus(param.status);
    setDraftValue(param.valueOrReason);
  }

  function saveEdit(key: ParameterKey) {
    onUpdateParameter(key, draftStatus, draftValue.trim() || "To be confirmed");
    setEditingKey(null);
  }

  return (
    <section
      aria-label="Extracted Brief"
      className="flex flex-col gap-5 rounded-2xl border border-[#E0E7FF] bg-white p-6 shadow-sm lg:p-7"
    >
      {/* Section Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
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
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"
                clipRule="evenodd"
              />
            </svg>
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-slate-900">
                2. Extracted Brief
              </h2>
              {engineBadge && (
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${engineBadge.classes}`}
                >
                  {engineBadge.label}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              14 fixed parameters in priority order. Edit any item to override.
            </p>
          </div>
        </div>

        {/* Filter Chips */}
        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label="Filter parameters by status"
        >
          {(["All", "Confirmed", "Unclear", "Missing"] as const).map(
            (option) => {
              const active = filter === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setFilter(option)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "border border-[#E0E7FF] bg-[#EEF2FF]/60 text-slate-700 hover:bg-[#E0E7FF]"
                  }`}
                >
                  {option}
                  {option !== "All"
                    ? ` (${counts[option]})`
                    : ` (${parameters.length})`}
                </button>
              );
            }
          )}
        </div>
      </div>

      {/* Visual Brief Readiness Data Visualization Strip */}
      <div className="grid grid-cols-1 items-center gap-5 rounded-xl border border-[#E0E7FF] bg-gradient-to-r from-[#EEF2FF]/70 via-[#F8FAFC] to-white p-4 md:grid-cols-12">
        <div className="flex items-center gap-4 md:col-span-5">
          <svg
            aria-label={`Brief readiness: ${confirmedPct}% confirmed`}
            viewBox="0 0 88 88"
            className="h-20 w-20 shrink-0"
          >
            <circle
              cx="44"
              cy="44"
              r={radius}
              fill="none"
              stroke="#FFE4E6"
              strokeWidth="10"
            />
            {counts.Unclear > 0 && (
              <circle
                cx="44"
                cy="44"
                r={radius}
                fill="none"
                stroke="#F59E0B"
                strokeWidth="10"
                strokeDasharray={`${unclearArc} ${circumference}`}
                strokeDashoffset={-confirmedArc}
                transform="rotate(-90 44 44)"
              />
            )}
            {counts.Confirmed > 0 && (
              <circle
                cx="44"
                cy="44"
                r={radius}
                fill="none"
                stroke="#10B981"
                strokeWidth="10"
                strokeDasharray={`${confirmedArc} ${circumference}`}
                transform="rotate(-90 44 44)"
              />
            )}
            <text
              x="44"
              y="47"
              textAnchor="middle"
              className="fill-slate-900 text-sm font-bold"
            >
              {confirmedPct}%
            </text>
          </svg>

          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
              Brief Readiness
            </div>
            <div className="mt-0.5 text-base font-bold text-slate-900">
              {counts.Confirmed} of {total} Parameters Confirmed
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              {counts.Unclear + counts.Missing} item(s) still require client
              clarification.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 md:col-span-7">
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-rose-100">
            {confirmedPct > 0 && (
              <div
                style={{ width: `${confirmedPct}%` }}
                className="bg-emerald-500 transition-all"
              />
            )}
            {unclearPct > 0 && (
              <div
                style={{ width: `${unclearPct}%` }}
                className="bg-amber-400 transition-all"
              />
            )}
            {missingPct > 0 && (
              <div
                style={{ width: `${missingPct}%` }}
                className="bg-rose-400 transition-all"
              />
            )}
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 font-semibold text-emerald-800">
              {counts.Confirmed} Confirmed ({confirmedPct}%)
            </div>
            <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-1.5 font-semibold text-amber-800">
              {counts.Unclear} Unclear ({unclearPct}%)
            </div>
            <div className="rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-1.5 font-semibold text-rose-800">
              {counts.Missing} Missing ({missingPct}%)
            </div>
          </div>
        </div>
      </div>

      {/* 2-Column Responsive Parameter Grid */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {filtered.map((param) => {
          const isEditing = editingKey === param.key;
          const isResolved = param.status === "Confirmed";

          return (
            <div
              key={param.key}
              className="flex flex-col justify-between rounded-xl border border-[#E0E7FF] bg-[#EEF2FF]/45 p-4 transition hover:bg-[#EEF2FF]/80"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">
                    {param.label}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                      STATUS_BADGE_CLASSES[param.status]
                    }`}
                  >
                    {param.status}
                  </span>
                  {param.quoteVerified && (
                    <span className="rounded-full bg-emerald-100/80 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                      Quote Verified
                    </span>
                  )}
                </div>

                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => startEdit(param)}
                    className="shrink-0 rounded-full border border-[#E0E7FF] bg-white px-3 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    Edit
                  </button>
                )}
              </div>

              {isEditing ? (
                <div className="mt-3 flex flex-col gap-2.5">
                  <label className="flex flex-col gap-1 text-xs font-medium text-slate-700">
                    Status
                    <select
                      value={draftStatus}
                      onChange={(e) =>
                        setDraftStatus(e.target.value as ParameterStatus)
                      }
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                    >
                      <option value="Confirmed">Confirmed</option>
                      <option value="Unclear">Unclear</option>
                      <option value="Missing">Missing</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-medium text-slate-700">
                    Value / Reason
                    <textarea
                      value={draftValue}
                      onChange={(e) => setDraftValue(e.target.value)}
                      rows={2}
                      className="rounded-lg border border-slate-300 bg-white p-2 text-xs text-slate-900"
                    />
                  </label>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingKey(null)}
                      className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => saveEdit(param.key)}
                      className="rounded-full bg-indigo-600 px-3.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      Save
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-2.5 flex flex-col gap-2 text-xs">
                  <p className="text-sm leading-snug text-slate-800">
                    {param.valueOrReason.trim()
                      ? param.valueOrReason
                      : "To be confirmed"}
                  </p>
                  <div className="rounded-lg border border-[#E0E7FF] bg-white/90 px-3 py-1.5 text-xs text-slate-600">
                    <span className="font-semibold text-slate-700">
                      Quote:{" "}
                    </span>
                    {param.quote && param.quote.trim() ? (
                      <span className="italic">&ldquo;{param.quote}&rdquo;</span>
                    ) : (
                      <span>
                        {isResolved ? "Manually confirmed" : "To be confirmed"}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
