import type { IncidentSuggestion, PriorityLevel } from '@/lib/types';
import type { ValidatedExtraction } from './schema';

export const SUGGESTION_LABEL = 'Suggestion only, not dispatched' as const;

export function runPlannerStage(
  extraction: ValidatedExtraction,
  priority: PriorityLevel
): IncidentSuggestion {
  if (extraction.suspicious.flagged) {
    return {
      teams: 'Hold for supervisor review; do not dispatch',
      label: SUGGESTION_LABEL,
    };
  }

  if (!extraction.location.text) {
    return {
      teams: 'Callback verification required before routing rescue team',
      label: SUGGESTION_LABEL,
    };
  }

  const resources = extraction.resources_needed.map((r) => r.toLowerCase());
  const hazards = extraction.hazards.map((h) => h.toLowerCase());
  const suggestions: string[] = [];

  if (resources.some((r) => r.includes('boat')) || (priority === 'Critical' && hazards.some((h) => h.includes('flood')))) {
    suggestions.push('Boat rescue team (NDRF), life jackets');
  }
  if (resources.some((r) => r.includes('ambulance') || r.includes('trauma')) || extraction.injuries === 'severe') {
    suggestions.push('Ambulance + trauma kit');
  }
  if (resources.some((r) => r.includes('insulin')) || extraction.vulnerable_groups.includes('medical patient')) {
    suggestions.push('Medical boat + emergency medication kit');
  }
  if (resources.some((r) => r.includes('oxygen'))) {
    suggestions.push('Medical oxygen cylinder unit');
  }
  if (hazards.some((h) => h.includes('electric')) || resources.some((r) => r.includes('power'))) {
    suggestions.push('Electricity board emergency crew + cordon team');
  }
  if (resources.some((r) => r.includes('tarpaulin'))) {
    suggestions.push('Municipal shelter logistics + tarpaulin sheets');
  }
  if (resources.some((r) => r.includes('tree'))) {
    suggestions.push('Municipal tree-clearing crew');
  }
  if (resources.some((r) => r.includes('diesel'))) {
    suggestions.push('Logistics van + 50L diesel jerrycans');
  }
  if (resources.some((r) => r.includes('water') || r.includes('food') || r.includes('ration'))) {
    suggestions.push('Relief boat with drinking water & dry rations');
  }

  if (suggestions.length === 0) {
    suggestions.push(
      priority === 'Low'
        ? 'Routine municipal / volunteer coordination'
        : 'Field verification patrol + assessment unit'
    );
  }

  return {
    teams: Array.from(new Set(suggestions)).join(', '),
    label: SUGGESTION_LABEL,
  };
}
