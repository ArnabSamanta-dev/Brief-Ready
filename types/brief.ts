export const PARAMETER_KEYS = [
  "projectName",
  "requesterAndContact",
  "projectType",
  "pages",
  "features",
  "contentProvider",
  "branding",
  "audience",
  "platformLimits",
  "deadline",
  "budget",
  "revisionsAndApprovals",
  "definitionOfDone",
  "maintenance",
] as const;

export type ParameterKey = (typeof PARAMETER_KEYS)[number];

export type ParameterStatus = "Confirmed" | "Unclear" | "Missing";

export interface ParameterDefinition {
  key: ParameterKey;
  label: string;
  priority: number;
  description: string;
}

export const PARAMETER_DEFINITIONS: readonly ParameterDefinition[] = [
  {
    key: "projectName",
    label: "Project Name",
    priority: 1,
    description: "Official name or working title of the project.",
  },
  {
    key: "requesterAndContact",
    label: "Requester & Contact",
    priority: 2,
    description: "Client/stakeholder name and primary contact details.",
  },
  {
    key: "projectType",
    label: "Project Type",
    priority: 3,
    description: "Type of deliverable (e.g., marketing site, web app, mobile app).",
  },
  {
    key: "pages",
    label: "Pages & Screens",
    priority: 4,
    description: "Required pages, views, or screen count and structure.",
  },
  {
    key: "features",
    label: "Core Features",
    priority: 5,
    description: "Specific functional requirements and integrations.",
  },
  {
    key: "contentProvider",
    label: "Content Provider",
    priority: 6,
    description: "Who supplies copy, images, and media assets.",
  },
  {
    key: "branding",
    label: "Branding & Visuals",
    priority: 7,
    description: "Brand guidelines, logo, colors, typography, or style references.",
  },
  {
    key: "audience",
    label: "Target Audience",
    priority: 8,
    description: "Intended end users or customer segments.",
  },
  {
    key: "platformLimits",
    label: "Platform & Tech Limits",
    priority: 9,
    description: "Hosting, browser/device support, CMS, or compliance constraints.",
  },
  {
    key: "deadline",
    label: "Deadline & Timeline",
    priority: 10,
    description: "Target launch date, milestones, or delivery schedule.",
  },
  {
    key: "budget",
    label: "Budget",
    priority: 11,
    description: "Allocated budget, range, or pricing constraints.",
  },
  {
    key: "revisionsAndApprovals",
    label: "Revisions & Approvals",
    priority: 12,
    description: "Review rounds, sign-off process, and decision makers.",
  },
  {
    key: "definitionOfDone",
    label: "Definition of Done",
    priority: 13,
    description: "Acceptance criteria and launch readiness requirements.",
  },
  {
    key: "maintenance",
    label: "Post-Launch Maintenance",
    priority: 14,
    description: "Ongoing support, updates, hosting handoff, or SLA expectations.",
  },
] as const;

export const PARAMETER_LABEL_MAP: Record<ParameterKey, string> =
  PARAMETER_DEFINITIONS.reduce(
    (acc, def) => {
      acc[def.key] = def.label;
      return acc;
    },
    {} as Record<ParameterKey, string>
  );

export const PARAMETER_PRIORITY_MAP: Record<ParameterKey, number> =
  PARAMETER_DEFINITIONS.reduce(
    (acc, def) => {
      acc[def.key] = def.priority;
      return acc;
    },
    {} as Record<ParameterKey, number>
  );

export interface ExtractedParameter {
  key: ParameterKey;
  label: string;
  status: ParameterStatus;
  valueOrReason: string;
  quote: string | null;
  quoteVerified: boolean;
  startIndex?: number;
  endIndex?: number;
}

export interface DiffChange {
  key: ParameterKey;
  label: string;
  previousStatus?: ParameterStatus;
  nextStatus: ParameterStatus;
  previousValue?: string;
  nextValue: string;
  changeType: "added" | "updated" | "status_changed" | "unchanged";
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  actor: "system" | "llm" | "rule-scanner" | "quote-verifier" | "user";
  action:
    | "extract"
    | "verify_quotes"
    | "rule_scan"
    | "manual_edit"
    | "diff_applied"
    | "error";
  summary: string;
  changes?: DiffChange[];
}

export interface BriefLog {
  id: string;
  createdAt: string;
  updatedAt: string;
  sourceText: string;
  parameters: ExtractedParameter[];
  events: ActivityEvent[];
  metadata?: {
    projectName?: string;
    team?: string;
    hackathon?: string;
  };
}
