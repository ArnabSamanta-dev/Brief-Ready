import { z } from "zod";
import { PARAMETER_KEYS } from "@/types/brief";

export const parameterKeySchema = z.enum(PARAMETER_KEYS);

export const parameterStatusSchema = z.enum([
  "Confirmed",
  "Unclear",
  "Missing",
]);

/**
 * Schema for raw LLM extraction output before deterministic quote verification.
 */
export const llmExtractedParameterSchema = z.object({
  key: parameterKeySchema,
  label: z.string().min(1).optional(),
  status: parameterStatusSchema,
  valueOrReason: z.string(),
  quote: z.string().nullable(),
  startIndex: z.number().int().nonnegative().optional(),
  endIndex: z.number().int().nonnegative().optional(),
});

export const llmExtractionOutputSchema = z.object({
  parameters: z.array(llmExtractedParameterSchema).min(1).max(14),
});

export const extractedParameterSchema = z.object({
  key: parameterKeySchema,
  label: z.string().min(1),
  status: parameterStatusSchema,
  valueOrReason: z.string(),
  quote: z.string().nullable(),
  quoteVerified: z.boolean(),
  startIndex: z.number().int().nonnegative().optional(),
  endIndex: z.number().int().nonnegative().optional(),
});

export const diffChangeSchema = z.object({
  key: parameterKeySchema,
  label: z.string().min(1),
  previousStatus: parameterStatusSchema.optional(),
  nextStatus: parameterStatusSchema,
  previousValue: z.string().optional(),
  nextValue: z.string(),
  changeType: z.enum(["added", "updated", "status_changed", "unchanged"]),
});

export const activityEventSchema = z.object({
  id: z.string().min(1),
  timestamp: z.string().min(1),
  actor: z.enum(["system", "llm", "rule-scanner", "quote-verifier", "user"]),
  action: z.enum([
    "extract",
    "verify_quotes",
    "rule_scan",
    "manual_edit",
    "diff_applied",
    "error",
  ]),
  summary: z.string(),
  changes: z.array(diffChangeSchema).optional(),
});

export const briefLogSchema = z.object({
  id: z.string().min(1),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
  sourceText: z.string(),
  parameters: z.array(extractedParameterSchema).min(1).max(14),
  events: z.array(activityEventSchema),
  metadata: z
    .object({
      projectName: z.string().optional(),
      team: z.string().optional(),
      hackathon: z.string().optional(),
    })
    .optional(),
  // Optional workspace snapshot fields for full browser-log round-tripping
  title: z.string().optional(),
  messageThread: z.array(z.string()).optional(),
  editableBrief: z.string().optional(),
  emailDraft: z
    .object({
      to: z.string(),
      subject: z.string(),
      body: z.string(),
    })
    .optional(),
  activityLog: z
    .array(
      z.object({
        id: z.string().min(1),
        timestamp: z.string().min(1),
        type: z.enum(["analyzed", "edited", "updated", "saved"]),
        summary: z.string(),
        changes: z.array(diffChangeSchema).optional(),
      })
    )
    .optional(),
});

export const vagueMatchSchema = z.object({
  term: z.string(),
  matchedText: z.string(),
  startIndex: z.number().int().nonnegative(),
  endIndex: z.number().int().positive(),
  category: z.enum(["timeline", "quality", "scope", "budget"]),
});

export const hintMatchSchema = z.object({
  kind: z.enum(["budget", "date", "pageCount", "number"]),
  matchedText: z.string(),
  startIndex: z.number().int().nonnegative(),
  endIndex: z.number().int().positive(),
});

export const ruleScanResultSchema = z.object({
  vagueMatches: z.array(vagueMatchSchema),
  hints: z.array(hintMatchSchema),
  hasVagueTerms: z.boolean(),
});

export const MAX_SOURCE_TEXT_LENGTH = 5_000;

export const analyzeBriefRequestSchema = z.object({
  sourceText: z
    .string({ error: "sourceText must be a plain text string." })
    .refine(
      (val) => val.trim().length > 0,
      "Client request text cannot be empty."
    )
    .refine(
      (val) => val.length <= MAX_SOURCE_TEXT_LENGTH,
      `Input text exceeds the ${MAX_SOURCE_TEXT_LENGTH.toLocaleString()} character limit.`
    ),
  previousBriefId: z.string().min(1).optional(),
});

export const analyzeBriefResponseSchema = z.object({
  brief: briefLogSchema,
  ruleScan: ruleScanResultSchema,
  warnings: z.array(z.string()),
  fallbackUsed: z.boolean().default(false),
  modelUsed: z.string().min(1).default("rules-fallback"),
  notice: z.string().nullable().default(null),
});

export const updateBriefRequestSchema = z.object({
  parameters: z.array(extractedParameterSchema),
  note: z.string().max(500).optional(),
});

export type LLMExtractedParameter = z.infer<typeof llmExtractedParameterSchema>;
export type LLMExtractionOutput = z.infer<typeof llmExtractionOutputSchema>;
export type VagueMatch = z.infer<typeof vagueMatchSchema>;
export type HintMatch = z.infer<typeof hintMatchSchema>;
export type RuleScanResult = z.infer<typeof ruleScanResultSchema>;
export type AnalyzeBriefRequest = z.infer<typeof analyzeBriefRequestSchema>;
export type AnalyzeBriefResponse = z.infer<typeof analyzeBriefResponseSchema>;
export type UpdateBriefRequest = z.infer<typeof updateBriefRequestSchema>;
