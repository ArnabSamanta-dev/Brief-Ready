import type { HintMatch, RuleScanResult, VagueMatch } from "@/lib/schema";

interface VagueTermRule {
  term: string;
  pattern: RegExp;
  category: VagueMatch["category"];
}

const VAGUE_TERM_RULES: readonly VagueTermRule[] = [
  { term: "ASAP", pattern: /\bASAP\b/gi, category: "timeline" },
  { term: "quickly", pattern: /\bquickly\b/gi, category: "timeline" },
  { term: "soon", pattern: /\bsoon\b/gi, category: "timeline" },
  { term: "modern", pattern: /\bmodern\b/gi, category: "quality" },
  { term: "clean", pattern: /\bclean\b/gi, category: "quality" },
  { term: "simple", pattern: /\bsimple\b/gi, category: "scope" },
  { term: "nice", pattern: /\bnice\b/gi, category: "quality" },
  { term: "good", pattern: /\bgood\b/gi, category: "quality" },
  { term: "cheap", pattern: /\bcheap\b/gi, category: "budget" },
  { term: "etc.", pattern: /\betc(?:\.(?!\w)|\b)/gi, category: "scope" },
];

interface HintPatternRule {
  kind: HintMatch["kind"];
  pattern: RegExp;
}

const SPECIFIC_HINT_RULES: readonly HintPatternRule[] = [
  {
    kind: "budget",
    pattern:
      /(?:\$|€|£|₹)\s*\d[\d,]*(?:\.\d{1,2})?(?:\s*[kKmMbB]\b)?|\b(?:USD|EUR|GBP|INR|CAD|AUD|Rs\.?)\s*\d[\d,]*(?:\.\d{1,2})?(?:\s*[kKmMbB]\b)?|\b\d[\d,]*(?:\.\d{1,2})?(?:\s*[kKmMbB])?\s*(?:USD|EUR|GBP|INR|dollars?|euros?|pounds?|rupees?|bucks)\b/gi,
  },
  {
    kind: "date",
    pattern:
      /\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b|\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s*\d{4})?\b|\b\d{1,2}\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)(?:\s+\d{4})?\b|\b\d+\s+(?:business\s+)?(?:days?|weeks?|months?|years?)\b/gi,
  },
  {
    kind: "pageCount",
    pattern: /\b\d+\s+(?:pages?|screens?|views?|sections?|tabs?)\b/gi,
  },
];

const GENERIC_NUMBER_PATTERN = /\b\d[\d,]*(?:\.\d+)?%?\b/g;

function collectMatches(
  text: string,
  pattern: RegExp
): Array<{ matchedText: string; startIndex: number; endIndex: number }> {
  const results: Array<{
    matchedText: string;
    startIndex: number;
    endIndex: number;
  }> = [];
  const regex = new RegExp(pattern.source, pattern.flags);
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match[0].length === 0) {
      regex.lastIndex += 1;
      continue;
    }
    results.push({
      matchedText: match[0],
      startIndex: match.index,
      endIndex: match.index + match[0].length,
    });
  }

  return results;
}

function overlapsAny(
  startIndex: number,
  endIndex: number,
  ranges: ReadonlyArray<{ startIndex: number; endIndex: number }>
): boolean {
  return ranges.some(
    (range) => startIndex < range.endIndex && endIndex > range.startIndex
  );
}

/**
 * Deterministically scans source text for vague terms (with exact offsets)
 * and explicit numeric/date/budget/page-count hints without inventing facts.
 */
export function scanTextRules(sourceText: string): RuleScanResult {
  if (!sourceText || sourceText.trim().length === 0) {
    return {
      vagueMatches: [],
      hints: [],
      hasVagueTerms: false,
    };
  }

  const vagueMatches: VagueMatch[] = [];
  for (const rule of VAGUE_TERM_RULES) {
    for (const hit of collectMatches(sourceText, rule.pattern)) {
      vagueMatches.push({
        term: rule.term,
        matchedText: hit.matchedText,
        startIndex: hit.startIndex,
        endIndex: hit.endIndex,
        category: rule.category,
      });
    }
  }
  vagueMatches.sort((a, b) => a.startIndex - b.startIndex);

  const hints: HintMatch[] = [];
  for (const rule of SPECIFIC_HINT_RULES) {
    for (const hit of collectMatches(sourceText, rule.pattern)) {
      if (!overlapsAny(hit.startIndex, hit.endIndex, hints)) {
        hints.push({
          kind: rule.kind,
          matchedText: hit.matchedText,
          startIndex: hit.startIndex,
          endIndex: hit.endIndex,
        });
      }
    }
  }

  for (const hit of collectMatches(sourceText, GENERIC_NUMBER_PATTERN)) {
    if (!overlapsAny(hit.startIndex, hit.endIndex, hints)) {
      hints.push({
        kind: "number",
        matchedText: hit.matchedText,
        startIndex: hit.startIndex,
        endIndex: hit.endIndex,
      });
    }
  }

  hints.sort((a, b) => a.startIndex - b.startIndex);

  return {
    vagueMatches,
    hints,
    hasVagueTerms: vagueMatches.length > 0,
  };
}

export function hasVagueTerms(text: string): boolean {
  if (!text || text.trim().length === 0) {
    return false;
  }
  return VAGUE_TERM_RULES.some((rule) => {
    const regex = new RegExp(rule.pattern.source, rule.pattern.flags);
    return regex.test(text);
  });
}
