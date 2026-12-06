import type { IncidentCard, LangTag } from '@/lib/types';
import { runAuditorStage } from './auditor';
import { maxPriority, runDeduperStage } from './deduper';
import { runExtractorStage, type ExtractorOptions } from './extractor';
import { maskPII } from './masking';
import { runPlannerStage } from './planner';
import { runPrioritizerStage } from './prioritizer';
import type { ValidatedExtraction } from './schema';

export interface PipelineRunInput {
  rawMessage: string;
  messageId: string;
  sourceChannel?: string;
  timestamp?: string;
  existingIncidents: IncidentCard[];
  nextIncidentNumber: number;
  extractorOptions?: ExtractorOptions;
}

export interface PipelineRunOutput {
  action: 'created' | 'merged';
  incident: IncidentCard;
  mergedIntoId: string | null;
  usedFallback: boolean;
  errorReason: string | null;
}

export function mapLanguageToTag(lang: ValidatedExtraction['language']): LangTag {
  if (lang === 'en') return 'EN';
  if (lang === 'hi') return 'HI';
  if (lang === 'bn' || lang === 'banglish') return 'BN';
  return 'Mixed';
}

function formatConfidenceLabel(pct: number): 'High' | 'Medium' | 'Low' {
  if (pct >= 80) return 'High';
  if (pct >= 50) return 'Medium';
  return 'Low';
}

function formatPeopleLabel(ext: ValidatedExtraction): string {
  if (ext.people_trapped !== null && ext.people_trapped > 0) {
    return `${ext.people_trapped} trapped`;
  }
  if (ext.people_affected !== null) {
    return ext.people_affected === 1 ? '1 person' : `${ext.people_affected} people`;
  }
  if (ext.vulnerable_groups.length > 0) {
    return ext.vulnerable_groups.join(', ');
  }
  return 'Unknown';
}

function formatInjuriesLabel(ext: ValidatedExtraction): string {
  if (ext.injuries === 'severe') return 'Severe / urgent';
  if (ext.injuries === 'mentioned') return 'Mentioned / medical';
  if (ext.injuries === 'none') return 'None reported';
  return 'Unverified';
}

function formatSummaryTitle(ext: ValidatedExtraction): string {
  if (ext.suspicious.flagged) {
    return 'Prompt injection attempt detected in message';
  }
  const hazard = ext.hazards[0]
    ? ext.hazards[0].charAt(0).toUpperCase() + ext.hazards[0].slice(1)
    : 'Incident report';
  const loc = ext.location.text ? ` near ${ext.location.text}` : '';
  const people =
    ext.people_trapped && ext.people_trapped > 0
      ? ` (${ext.people_trapped} trapped)`
      : ext.people_affected && ext.people_affected > 0
        ? ` (${ext.people_affected} affected)`
        : '';
  return `${hazard}${loc}${people}`;
}

export async function runFiveStagePipeline(
  input: PipelineRunInput
): Promise<PipelineRunOutput> {
  const { maskedText } = maskPII(input.rawMessage);

  // Stage 1: Extractor (Gemini -> 1 retry -> Fallback)
  const extracted = await runExtractorStage(
    input.rawMessage,
    input.messageId,
    input.extractorOptions
  );

  // Stage 5 (grounding verification on extraction before ranking/planning)
  const auditedExtraction = runAuditorStage(extracted.extraction, maskedText);

  // Stage 2: Prioritizer (rules on extracted structured fields only)
  const { priority, reason } = runPrioritizerStage(auditedExtraction);

  // Stage 3: Deduper (location evidence required in both)
  const dedupe = runDeduperStage(auditedExtraction, input.existingIncidents);

  // Stage 4: Planner (non-binding suggestions only)
  const suggestion = runPlannerStage(auditedExtraction, priority);

  const nowIst =
    input.timestamp ||
    new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Kolkata',
    }) + ' IST';

  if (dedupe.merged && dedupe.targetIncidentId) {
    const existing = input.existingIncidents.find(
      (i) => i.id === dedupe.targetIncidentId
    )!;
    const newMergedCount = existing.mergedCount + 1;
    const updatedPriority = maxPriority(existing.priority, priority);
    const mergedConfidence = Math.min(
      98,
      Math.max(existing.confidence, Math.round(auditedExtraction.confidence * 100) + 4)
    );
    const updatedBadges = existing.badges.filter(
      (b) => !b.startsWith('Merged from ')
    );
    updatedBadges.unshift(`Merged from ${newMergedCount} reports`);
    if (extracted.usedFallback && !updatedBadges.includes('Fallback mode')) {
      updatedBadges.push('Fallback mode');
    }

    const updatedIncident: IncidentCard = {
      ...existing,
      priority: updatedPriority,
      confidence: mergedConfidence,
      confidenceLabel: formatConfidenceLabel(mergedConfidence),
      badges: updatedBadges,
      mergedCount: newMergedCount,
      mergedMessageIds: [...existing.mergedMessageIds, input.messageId],
      original: `${existing.original}\n+ ${maskedText}`,
      suggestion: runPlannerStage(auditedExtraction, updatedPriority),
    };

    return {
      action: 'merged',
      incident: updatedIncident,
      mergedIntoId: existing.id,
      usedFallback: extracted.usedFallback,
      errorReason: extracted.errorReason,
    };
  }

  const badges: string[] = [];
  if (auditedExtraction.suspicious.flagged) {
    badges.push('Suspicious');
  }
  if (extracted.usedFallback) {
    badges.push('Fallback mode');
  }
  if (auditedExtraction.needs_human_verification && !auditedExtraction.suspicious.flagged) {
    badges.push('Needs human verification');
  }
  if (dedupe.potentialDuplicateUnlocated) {
    badges.push('Unlocated — kept separate');
  }

  const confidencePct = Math.round(auditedExtraction.confidence * 100);
  const status = auditedExtraction.suspicious.flagged
    ? 'suspicious'
    : auditedExtraction.needs_human_verification
      ? 'needs_verification'
      : 'default';

  const newIncident: IncidentCard = {
    id: `INC-${input.nextIncidentNumber}`,
    priority,
    title: formatSummaryTitle(auditedExtraction),
    reason,
    location: auditedExtraction.location.text,
    normalizedLocation: auditedExtraction.location.normalized,
    people: formatPeopleLabel(auditedExtraction),
    injuries: formatInjuriesLabel(auditedExtraction),
    resources:
      auditedExtraction.resources_needed.length > 0
        ? auditedExtraction.resources_needed.join(', ')
        : 'Pending review',
    confidence: confidencePct,
    confidenceLabel: formatConfidenceLabel(confidencePct),
    lang: mapLanguageToTag(auditedExtraction.language),
    badges,
    status,
    original: maskedText,
    timestamp: nowIst,
    sourceChannel: input.sourceChannel || 'web',
    mergedCount: 1,
    mergedMessageIds: [input.messageId],
    suggestion,
    extraction: {
      ...auditedExtraction,
      reason,
    },
  };

  return {
    action: 'created',
    incident: newIncident,
    mergedIntoId: null,
    usedFallback: extracted.usedFallback,
    errorReason: extracted.errorReason,
  };
}
