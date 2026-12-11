import {
  PARAMETER_DEFINITIONS,
  PARAMETER_LABEL_MAP,
  PARAMETER_PRIORITY_MAP,
  type ExtractedParameter,
  type ParameterKey,
} from "@/types/brief";
import type { LLMExtractedParameter } from "@/lib/schema";
import { hasVagueTerms } from "@/lib/rules";

export type VerifiableParameterInput =
  | ExtractedParameter
  | LLMExtractedParameter;

function findVerbatimQuoteSpan(
  sourceText: string,
  quote: string | null | undefined,
  preferredStart?: number
): { startIndex: number; endIndex: number } | null {
  if (!sourceText || !quote || quote.trim().length === 0) {
    return null;
  }

  if (
    typeof preferredStart === "number" &&
    preferredStart >= 0 &&
    sourceText.startsWith(quote, preferredStart)
  ) {
    return {
      startIndex: preferredStart,
      endIndex: preferredStart + quote.length,
    };
  }

  const index = sourceText.indexOf(quote);
  if (index === -1) {
    return null;
  }

  return {
    startIndex: index,
    endIndex: index + quote.length,
  };
}

/**
 * Verifies every parameter's quote verbatim against sourceText.
 * - If status === "Confirmed" and quote is missing or not found verbatim in sourceText,
 *   downgrades status to "Missing" (or "Unclear" if a vague word matched) and sets quoteVerified = false.
 * - Never silently invents quotes or facts.
 * - Ensures all 14 fixed parameters are present and ordered by priority.
 */
export function verifyQuotesInText(
  sourceText: string,
  parameters: ReadonlyArray<VerifiableParameterInput>
): ExtractedParameter[] {
  const byKey = new Map<ParameterKey, VerifiableParameterInput>();
  for (const param of parameters) {
    if (!byKey.has(param.key)) {
      byKey.set(param.key, param);
    }
  }

  const verified: ExtractedParameter[] = PARAMETER_DEFINITIONS.map((def) => {
    const raw = byKey.get(def.key);

    if (!raw) {
      return {
        key: def.key,
        label: def.label,
        status: "Missing",
        valueOrReason: "Not mentioned in the client request.",
        quote: null,
        quoteVerified: false,
      };
    }

    const label = raw.label?.trim() || PARAMETER_LABEL_MAP[raw.key];
    const span = findVerbatimQuoteSpan(sourceText, raw.quote, raw.startIndex);
    const quoteVerified = span !== null;

    if (raw.status === "Confirmed" && !quoteVerified) {
      const vagueMatched =
        (raw.quote ? hasVagueTerms(raw.quote) : false) ||
        hasVagueTerms(raw.valueOrReason);

      return {
        key: raw.key,
        label,
        status: vagueMatched ? "Unclear" : "Missing",
        valueOrReason: raw.valueOrReason,
        quote: raw.quote,
        quoteVerified: false,
      };
    }

    return {
      key: raw.key,
      label,
      status: raw.status,
      valueOrReason: raw.valueOrReason,
      quote: raw.quote,
      quoteVerified,
      ...(span
        ? { startIndex: span.startIndex, endIndex: span.endIndex }
        : {}),
    };
  });

  verified.sort(
    (a, b) => PARAMETER_PRIORITY_MAP[a.key] - PARAMETER_PRIORITY_MAP[b.key]
  );

  return verified;
}
