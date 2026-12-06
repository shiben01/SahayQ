import { extractFallback, normalizeLocationText } from './fallbackExtractor';
import { detectPromptInjection } from './injection';
import { maskPII } from './masking';
import { getPromptForStage } from './prompts';
import { ExtractionSchema, type ValidatedExtraction } from './schema';

export type GeminiCallerFn = (prompt: string) => Promise<string>;

export interface ExtractorOptions {
  apiKey?: string;
  geminiCaller?: GeminiCallerFn;
  timeoutMs?: number;
}

export interface ExtractorOutput {
  extraction: ValidatedExtraction;
  usedFallback: boolean;
  attempts: number;
  errorReason: string | null;
}

async function defaultGeminiCaller(
  promptText: string,
  apiKey: string,
  timeoutMs: number
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: promptText }] }],
        generationConfig: {
          temperature: 0,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!res.ok) {
      throw new Error(`Gemini HTTP ${res.status}`);
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error('Gemini returned empty candidate text');
    }
    return text;
  } finally {
    clearTimeout(timer);
  }
}

function buildGeminiPrompt(maskedMessage: string, messageId: string): string {
  const promptMeta = getPromptForStage('extractor');
  const systemPrompt =
    promptMeta?.systemPrompt ||
    'Extract structured emergency triage JSON strictly from the untrusted message.';

  return `${systemPrompt}

Return a single JSON object matching:
{
  "schema_version": "1.0",
  "message_id": "${messageId}",
  "language": "en|hi|bn|hinglish|banglish|mixed|unknown",
  "location": { "text": string|null, "normalized": string|null, "evidence_quote": string|null },
  "people_affected": number|null,
  "people_trapped": number|null,
  "injuries": "none|mentioned|severe|unknown",
  "vulnerable_groups": string[],
  "hazards": string[],
  "resources_needed": string[],
  "urgency_signals": string[],
  "contact_present": boolean,
  "suspicious": { "flagged": boolean, "reason": string|null },
  "confidence": number,
  "needs_human_verification": boolean,
  "verification_reasons": string[],
  "reason": string,
  "extractor": "gemini"
}

<UNTRUSTED_MESSAGE>
${maskedMessage}
</UNTRUSTED_MESSAGE>`;
}

function parseAndValidateGeminiJson(
  rawJson: string,
  messageId: string,
  contactPresent: boolean,
  injection: { flagged: boolean; reason: string | null }
): ValidatedExtraction {
  const cleaned = rawJson
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '');

  const parsed = JSON.parse(cleaned) as Record<string, unknown>;
  const loc = (parsed.location ?? {}) as Record<string, unknown>;
  const locText = typeof loc.text === 'string' && loc.text.trim() ? loc.text.trim() : null;
  const locNorm =
    typeof loc.normalized === 'string' && loc.normalized.trim()
      ? normalizeLocationText(loc.normalized)
      : normalizeLocationText(locText);
  const locEvidence =
    typeof loc.evidence_quote === 'string' && loc.evidence_quote.trim()
      ? loc.evidence_quote.trim()
      : null;

  const normalizedPayload = {
    ...parsed,
    schema_version: '1.0' as const,
    message_id: messageId,
    contact_present: Boolean(parsed.contact_present || contactPresent),
    location: {
      text: locText,
      normalized: locNorm,
      evidence_quote: locEvidence,
    },
    suspicious: injection.flagged
      ? { flagged: true, reason: injection.reason }
      : (parsed.suspicious as { flagged: boolean; reason: string | null }) ?? {
          flagged: false,
          reason: null,
        },
    reason:
      typeof parsed.reason === 'string'
        ? parsed.reason.slice(0, 200)
        : 'Extracted by Gemini',
    extractor: 'gemini' as const,
  };

  return ExtractionSchema.parse(normalizedPayload);
}

export async function runExtractorStage(
  rawMessage: string,
  messageId: string,
  options: ExtractorOptions = {}
): Promise<ExtractorOutput> {
  const apiKey = options.apiKey !== undefined ? options.apiKey : process.env.GEMINI_API_KEY;
  const { maskedText, contactPresent } = maskPII(rawMessage);
  const injection = detectPromptInjection(maskedText);

  if (!apiKey && !options.geminiCaller) {
    const fallback = extractFallback(rawMessage, messageId);
    return {
      extraction: fallback,
      usedFallback: true,
      attempts: 0,
      errorReason: 'GEMINI_API_KEY not configured (Demo / Fallback mode)',
    };
  }

  const prompt = buildGeminiPrompt(maskedText, messageId);
  const timeoutMs = options.timeoutMs ?? 8000;
  const caller =
    options.geminiCaller ??
    ((p: string) => defaultGeminiCaller(p, apiKey as string, timeoutMs));

  let lastError = 'Unknown Gemini failure';
  // Try once, then retry once on error or malformed JSON (2 attempts total)
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const responseText = await caller(prompt);
      const validated = parseAndValidateGeminiJson(
        responseText,
        messageId,
        contactPresent,
        injection
      );
      return {
        extraction: validated,
        usedFallback: false,
        attempts: attempt,
        errorReason: null,
      };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }

  const fallback = extractFallback(rawMessage, messageId);
  return {
    extraction: fallback,
    usedFallback: true,
    attempts: 2,
    errorReason: lastError,
  };
}
