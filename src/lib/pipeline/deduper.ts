import type { IncidentCard, PriorityLevel } from '@/lib/types';
import { normalizeLocationText } from './fallbackExtractor';
import type { ValidatedExtraction } from './schema';

export interface DeduperResult {
  merged: boolean;
  targetIncidentId: string | null;
  potentialDuplicateUnlocated: boolean;
}

const PRIORITY_RANK: Record<PriorityLevel, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

export function maxPriority(a: PriorityLevel, b: PriorityLevel): PriorityLevel {
  return PRIORITY_RANK[a] >= PRIORITY_RANK[b] ? a : b;
}

function hasOverlappingHazardOrResource(
  existing: IncidentCard,
  incoming: ValidatedExtraction
): boolean {
  const existingHazards = new Set(existing.extraction.hazards.map((h) => h.toLowerCase()));
  const existingResources = new Set(existing.extraction.resources_needed.map((r) => r.toLowerCase()));

  for (const h of incoming.hazards) {
    if (existingHazards.has(h.toLowerCase())) return true;
  }
  for (const r of incoming.resources_needed) {
    if (existingResources.has(r.toLowerCase())) return true;
  }
  return false;
}

/**
 * Stage 3: Deduper
 * Merges ONLY when BOTH reports have a non-null matching normalized location.
 * Otherwise keeps separate and flags if similar without location.
 */
export function runDeduperStage(
  incoming: ValidatedExtraction,
  existingIncidents: IncidentCard[]
): DeduperResult {
  const incomingNorm =
    incoming.location.normalized ?? normalizeLocationText(incoming.location.text);

  // MH-08: Never merge if incoming report has no location
  if (!incomingNorm) {
    const similarExists = existingIncidents.some(
      (inc) => inc.status !== 'rejected' && hasOverlappingHazardOrResource(inc, incoming)
    );
    return {
      merged: false,
      targetIncidentId: null,
      potentialDuplicateUnlocated: similarExists,
    };
  }

  for (const inc of existingIncidents) {
    if (inc.status === 'rejected') continue;
    const existingNorm = inc.normalizedLocation ?? normalizeLocationText(inc.location);
    if (!existingNorm) continue; // MH-08: Both must have location

    const exactMatch = existingNorm === incomingNorm;
    const prefixMatch =
      (existingNorm.length >= 10 && incomingNorm.includes(existingNorm)) ||
      (incomingNorm.length >= 10 && existingNorm.includes(incomingNorm));

    if (exactMatch || prefixMatch) {
      return {
        merged: true,
        targetIncidentId: inc.id,
        potentialDuplicateUnlocated: false,
      };
    }
  }

  return {
    merged: false,
    targetIncidentId: null,
    potentialDuplicateUnlocated: false,
  };
}
