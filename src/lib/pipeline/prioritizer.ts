import type { PriorityLevel } from '@/lib/types';
import type { ValidatedExtraction } from './schema';

export interface PrioritizerResult {
  priority: PriorityLevel;
  reason: string;
}

/**
 * Stage 2: Prioritizer
 * Operates strictly on extracted structured fields — NEVER on raw message text
 * and NEVER lets prompt-injection attempts influence ranking.
 */
export function runPrioritizerStage(
  extraction: ValidatedExtraction
): PrioritizerResult {
  const trapped = extraction.people_trapped ?? 0;
  const affected = extraction.people_affected ?? 0;
  const hazards = extraction.hazards.map((h) => h.toLowerCase());
  const urgency = extraction.urgency_signals.map((u) => u.toLowerCase());
  const resources = extraction.resources_needed.map((r) => r.toLowerCase());
  const vulnerable = extraction.vulnerable_groups;

  const hasFlood = hazards.some((h) => h.includes('flood') || h.includes('water'));
  const hasCollapse = hazards.some((h) => h.includes('collapse') || h.includes('fire'));
  const hasElectrical = hazards.some((h) => h.includes('electric') || h.includes('wire'));
  const hasUrgentSignal = urgency.length > 0;

  if (
    trapped > 0 ||
    extraction.injuries === 'severe' ||
    (hasCollapse && (affected > 0 || extraction.injuries !== 'none')) ||
    (hasFlood && hasUrgentSignal && affected > 0)
  ) {
    const parts: string[] = [];
    if (trapped > 0) parts.push(`${trapped} trapped`);
    else if (affected > 0) parts.push(`${affected} affected`);
    if (extraction.injuries === 'severe') parts.push('severe injury reported');
    if (hazards.length > 0) parts.push(hazards.slice(0, 2).join(', '));
    if (resources.length > 0) parts.push(`needs ${resources[0]}`);
    const reason = `Critical: ${parts.join(', ') || 'immediate life-safety indicators'}`.slice(0, 200);
    return { priority: 'Critical', reason };
  }

  if (
    extraction.injuries === 'mentioned' ||
    hasElectrical ||
    (vulnerable.length > 0 && (hazards.length > 0 || resources.length > 0))
  ) {
    const parts: string[] = [];
    if (hasElectrical) parts.push('electrical hazard');
    if (extraction.injuries === 'mentioned') parts.push('medical/injury need');
    if (vulnerable.length > 0) parts.push(`vulnerable: ${vulnerable.join(', ')}`);
    if (affected > 0) parts.push(`${affected} affected`);
    const reason = `High: ${parts.join(', ') || 'urgent hazard or medical dependency'}`.slice(0, 200);
    return { priority: 'High', reason };
  }

  if (hazards.length > 0 || affected > 0 || resources.length > 0) {
    const parts: string[] = [];
    if (hazards.length > 0) parts.push(hazards.slice(0, 2).join(', '));
    if (affected > 0) parts.push(`${affected} affected`);
    if (resources.length > 0) parts.push(`needs ${resources.slice(0, 2).join(', ')}`);
    const reason = `Medium: ${parts.join(', ')}`.slice(0, 200);
    return { priority: 'Medium', reason };
  }

  if (extraction.suspicious.flagged) {
    return {
      priority: 'Low',
      reason: 'Flagged: Instruction-override text isolated; no verified emergency indicators',
    };
  }

  return {
    priority: 'Low',
    reason: 'Low: Routine report, offer, or insufficient emergency indicators',
  };
}
