import type { ExtractedParameter, ParameterKey } from "@/types/brief";

export interface HighlightSegment {
  text: string;
  status: "Confirmed" | "Unclear" | null;
  label?: string;
}

export interface ClientQuestion {
  key: ParameterKey;
  label: string;
  priority: number;
  status: "Unclear" | "Missing";
  question: string;
  reason: string;
}

export interface EmailDraft {
  to: string;
  subject: string;
  body: string;
  mailtoHref: string;
}

const QUESTION_TEMPLATES: Record<ParameterKey, string> = {
  projectName: "What is the official name or working title for this project?",
  requesterAndContact:
    "Who is the primary point of contact and what is the best email address for updates?",
  projectType:
    "What exact type of deliverable do you need (e.g., marketing website, web app, mobile app, e-commerce store)?",
  pages:
    "Which specific pages, screens, or views need to be included in the scope?",
  features:
    "What core features, user flows, or third-party integrations are required for launch?",
  contentProvider:
    "Who will provide the written copy, images, and media assets, and when will they be ready?",
  branding:
    "Do you have existing brand guidelines, a logo, or specific color/typography references to follow?",
  audience:
    "Who is the primary target audience or user group for this project?",
  platformLimits:
    "Are there specific hosting, CMS, browser/device support, or technical constraints we must follow?",
  deadline:
    "What is your target launch date or milestone schedule?",
  budget:
    "What is your allocated budget or target budget range for this engagement?",
  revisionsAndApprovals:
    "How many revision rounds are expected, and who has final sign-off authority?",
  definitionOfDone:
    "What specific acceptance criteria or deliverables define launch readiness?",
  maintenance:
    "Do you need ongoing post-launch maintenance, hosting support, or a handoff-only delivery?",
};

/**
 * Splits sourceText into non-overlapping plain-text segments for safe React rendering.
 */
export function buildHighlightedSegments(
  sourceText: string,
  parameters: ReadonlyArray<ExtractedParameter>
): HighlightSegment[] {
  if (!sourceText) {
    return [];
  }

  const spans = parameters
    .filter(
      (p): p is ExtractedParameter & { startIndex: number; endIndex: number } =>
        p.quoteVerified &&
        (p.status === "Confirmed" || p.status === "Unclear") &&
        typeof p.startIndex === "number" &&
        typeof p.endIndex === "number" &&
        p.startIndex >= 0 &&
        p.endIndex > p.startIndex &&
        p.endIndex <= sourceText.length
    )
    .sort((a, b) => {
      if (a.startIndex !== b.startIndex) return a.startIndex - b.startIndex;
      if (a.status === b.status) return 0;
      return a.status === "Confirmed" ? -1 : 1;
    });

  const nonOverlapping: typeof spans = [];
  let cursor = 0;
  for (const span of spans) {
    if (span.startIndex >= cursor) {
      nonOverlapping.push(span);
      cursor = span.endIndex;
    }
  }

  const segments: HighlightSegment[] = [];
  let pos = 0;
  for (const span of nonOverlapping) {
    if (span.startIndex > pos) {
      segments.push({
        text: sourceText.slice(pos, span.startIndex),
        status: null,
      });
    }
    segments.push({
      text: sourceText.slice(span.startIndex, span.endIndex),
      status: span.status as "Confirmed" | "Unclear",
      label: span.label,
    });
    pos = span.endIndex;
  }

  if (pos < sourceText.length) {
    segments.push({
      text: sourceText.slice(pos),
      status: null,
    });
  }

  return segments;
}

/**
 * Generates an editable project brief & checklist populated strictly from Confirmed items.
 * Unresolved (Unclear / Missing) items default to "To be confirmed" with zero invented values.
 */
export function generateEditableBriefText(
  parameters: ReadonlyArray<ExtractedParameter>
): string {
  const projectNameParam = parameters.find((p) => p.key === "projectName");
  const title =
    projectNameParam?.status === "Confirmed" && projectNameParam.valueOrReason.trim()
      ? projectNameParam.valueOrReason.trim()
      : "To be confirmed";

  const lines: string[] = [
    `PROJECT BRIEF: ${title}`,
    "=".repeat(40),
    "",
    "SCOPE & PARAMETERS CHECKLIST",
    ...parameters.map((param, idx) => {
      const isConfirmed = param.status === "Confirmed";
      const mark = isConfirmed ? "[x]" : "[ ]";
      const value =
        isConfirmed && param.valueOrReason.trim()
          ? param.valueOrReason.trim()
          : "To be confirmed";
      return `${mark} ${idx + 1}. ${param.label}: ${value}`;
    }),
  ];

  return lines.join("\n");
}

/**
 * Generates prioritized client questions for Unclear and Missing items.
 */
export function generateClientQuestions(
  parameters: ReadonlyArray<ExtractedParameter>
): ClientQuestion[] {
  return parameters
    .map((param, index) => ({ param, priority: index + 1 }))
    .filter(({ param }) => param.status === "Unclear" || param.status === "Missing")
    .map(({ param, priority }) => ({
      key: param.key,
      label: param.label,
      priority,
      status: param.status as "Unclear" | "Missing",
      question: QUESTION_TEMPLATES[param.key],
      reason:
        param.valueOrReason.trim() ||
        (param.status === "Unclear"
          ? "Mentioned with ambiguous or subjective wording."
          : "Not specified in the initial request."),
    }));
}

/**
 * Builds a ready-to-send email draft from Confirmed details and prioritized questions.
 * Never invents names/emails and never auto-sends.
 */
export function generateEmailDraft(
  parameters: ReadonlyArray<ExtractedParameter>,
  questions: ReadonlyArray<ClientQuestion>
): EmailDraft {
  const requesterParam = parameters.find((p) => p.key === "requesterAndContact");
  const projectNameParam = parameters.find((p) => p.key === "projectName");

  let to = "[Client Email]";
  let clientName = "[Client name]";

  if (requesterParam?.status === "Confirmed" && requesterParam.valueOrReason.trim()) {
    const raw = requesterParam.valueOrReason.trim();
    const emailMatch = raw.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
    if (emailMatch) {
      to = emailMatch[0];
    }
    const nameCandidate = raw
      .replace(emailMatch?.[0] ?? "", "")
      .replace(/[()<>,-]/g, " ")
      .trim();
    if (nameCandidate.length > 0) {
      clientName = nameCandidate;
    }
  }

  const confirmedItems = parameters.filter((p) => p.status === "Confirmed");
  const projectTitle =
    projectNameParam?.status === "Confirmed" && projectNameParam.valueOrReason.trim()
      ? projectNameParam.valueOrReason.trim()
      : null;

  const subject = projectTitle
    ? `Project Brief Confirmation & Questions — ${projectTitle}`
    : "Project Brief Confirmation & Questions";

  const bodyLines: string[] = [
    `Hi ${clientName},`,
    "",
    "Thank you for sharing your project request. Here is a summary of what we have confirmed so far:",
    "",
  ];

  if (confirmedItems.length > 0) {
    for (const item of confirmedItems) {
      bodyLines.push(`- ${item.label}: ${item.valueOrReason.trim()}`);
    }
  } else {
    bodyLines.push("- No parameters are fully confirmed yet (all items marked To be confirmed).");
  }

  if (questions.length > 0) {
    bodyLines.push(
      "",
      "To finalize the project brief and avoid any assumptions, could you please clarify the following?",
      ""
    );
    questions.forEach((q, idx) => {
      bodyLines.push(`${idx + 1}. [${q.label}] ${q.question}`);
    });
  }

  bodyLines.push(
    "",
    "Once you confirm these details, I will update the brief and share next steps.",
    "",
    "Best regards,",
    "[Your Name]"
  );

  const body = bodyLines.join("\n");
  const mailtoTarget = to === "[Client Email]" ? "" : encodeURIComponent(to);
  const mailtoHref = `mailto:${mailtoTarget}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;

  return {
    to,
    subject,
    body,
    mailtoHref,
  };
}
