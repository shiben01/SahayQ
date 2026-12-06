import type { ValidatedExtraction } from './schema';

const NUMBER_WORDS: Record<number, string[]> = {
  0: ['0', 'zero', 'none'],
  1: ['1', 'one', 'ek', 'ekta'],
  2: ['2', 'two', 'do', 'dui', 'duto'],
  3: ['3', 'three', 'teen', 'tin', 'tinte'],
  4: ['4', 'four', 'char'],
  5: ['5', 'five', 'paanch', 'panch'],
  6: ['6', 'six', 'chhah', 'choy'],
};

const INJURY_EVIDENCE_TERMS = [
  'injur',
  'bleed',
  'fracture',
  'head',
  'unconscious',
  'shock',
  'hurt',
  'pain',
  'diabetic',
  'insulin',
  'pregnant',
  'oxygen',
  'medical',
  'patient',
  'ghayal',
  'khoon',
  'behosh',
  'dawa',
  'mohila',
  'घायल',
  'खून',
  'बेहोश',
  'दवा',
];

function normalizeForMatch(s: string): string {
  return s.toLowerCase().replace(/\s+/g, ' ').trim();
}

function isNumberSupported(num: number, textNorm: string): boolean {
  if (textNorm.includes(String(num))) return true;
  const words = NUMBER_WORDS[num];
  if (!words) return false;
  return words.some((w) => new RegExp(`\\b${w}\\b`, 'i').test(textNorm));
}

/**
 * Stage 5: Auditor
 * Verifies every extracted claim against the original message text.
 * Unsupported values set needs_human_verification = true and record verification_reasons.
 */
export function runAuditorStage(
  extraction: ValidatedExtraction,
  originalText: string
): ValidatedExtraction {
  const textNorm = normalizeForMatch(originalText);
  const reasons = new Set<string>(extraction.verification_reasons);
  let needsVerification = extraction.needs_human_verification;

  // 1. Location evidence verification
  if (extraction.location.text !== null) {
    const quote = extraction.location.evidence_quote;
    if (!quote || !textNorm.includes(normalizeForMatch(quote))) {
      needsVerification = true;
      reasons.add('Unsupported location claim: evidence quote not found in original text');
    }
  } else {
    needsVerification = true;
    reasons.add('Location unknown — callback required');
  }

  // 2. People counts verification
  if (
    extraction.people_affected !== null &&
    extraction.people_affected > 0 &&
    !isNumberSupported(extraction.people_affected, textNorm)
  ) {
    needsVerification = true;
    reasons.add(
      `Unsupported people_affected (${extraction.people_affected}) not found in original text`
    );
  }

  if (
    extraction.people_trapped !== null &&
    extraction.people_trapped > 0 &&
    !isNumberSupported(extraction.people_trapped, textNorm)
  ) {
    needsVerification = true;
    reasons.add(
      `Unsupported people_trapped (${extraction.people_trapped}) not found in original text`
    );
  }

  // 3. Injuries verification
  if (extraction.injuries === 'severe' || extraction.injuries === 'mentioned') {
    const hasInjuryEvidence = INJURY_EVIDENCE_TERMS.some((term) => textNorm.includes(term));
    if (!hasInjuryEvidence) {
      needsVerification = true;
      reasons.add(
        `Unsupported injury status (${extraction.injuries}) not grounded in original text`
      );
    }
  }

  // 4. Confidence / fallback / suspicious gates
  if (extraction.confidence < 0.8) {
    needsVerification = true;
    reasons.add('Confidence below 80% threshold');
  }

  if (extraction.extractor === 'rule_based_fallback') {
    needsVerification = true;
    reasons.add('Extracted via rule-based fallback');
  }

  if (extraction.suspicious.flagged) {
    needsVerification = true;
    reasons.add('Prompt injection attempt flagged');
  }

  return {
    ...extraction,
    needs_human_verification: needsVerification,
    verification_reasons: Array.from(reasons),
  };
}
