import { z } from 'zod';

export const ExtractionLocationSchema = z.object({
  text: z.string().nullable(),
  normalized: z.string().nullable(),
  evidence_quote: z.string().nullable(),
});

export const ExtractionSchema = z.object({
  schema_version: z.literal('1.0'),
  message_id: z.string().min(1),
  language: z.enum(['en', 'hi', 'bn', 'hinglish', 'banglish', 'mixed', 'unknown']),
  location: ExtractionLocationSchema,
  people_affected: z.number().int().nonnegative().nullable(),
  people_trapped: z.number().int().nonnegative().nullable(),
  injuries: z.enum(['none', 'mentioned', 'severe', 'unknown']),
  vulnerable_groups: z.array(z.string()),
  hazards: z.array(z.string()),
  resources_needed: z.array(z.string()),
  urgency_signals: z.array(z.string()),
  contact_present: z.boolean(),
  suspicious: z.object({
    flagged: z.boolean(),
    reason: z.string().nullable(),
  }),
  confidence: z.number().min(0).max(1),
  needs_human_verification: z.boolean(),
  verification_reasons: z.array(z.string()),
  reason: z.string().max(200),
  extractor: z.enum(['gemini', 'rule_based_fallback']),
});

export type ValidatedExtraction = z.infer<typeof ExtractionSchema>;
