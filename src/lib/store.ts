import fs from 'node:fs';
import path from 'node:path';
import type {
  AuditLogEntry,
  IncidentCard,
  PipelineTelemetry,
  PriorityLevel,
  RejectReason,
  ScenarioMessage,
} from '@/lib/types';
import { runFiveStagePipeline, type PipelineRunOutput } from './pipeline';
import { normalizeLocationText } from './pipeline/fallbackExtractor';
import type { ExtractorOptions } from './pipeline/extractor';
import { loadPromptVersions } from './pipeline/prompts';

interface StoreState {
  incidents: IncidentCard[];
  auditLog: AuditLogEntry[];
  telemetry: PipelineTelemetry;
  nextIncidentNumber: number;
  nextMessageNumber: number;
}

const PRIORITY_ORDER: Record<PriorityLevel, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

const SEED_AUDIT_LOG: AuditLogEntry[] = [
  {
    id: 'AUD-104',
    timestamp: '23:18 IST',
    action: 'Confirm',
    incidentId: 'INC-101',
    operator: 'Op. S. Verma',
    before: 'Needs verification',
    after: 'Confirmed (Verified location: Rampur School Road)',
    resultBadge: 'Verified',
  },
  {
    id: 'AUD-103',
    timestamp: '23:12 IST',
    action: 'Edit',
    incidentId: 'INC-109',
    operator: 'Op. A. Sen',
    before: 'Location "Station Rd"',
    after: '"Station Road, Sector 2"',
    resultBadge: 'Updated',
  },
  {
    id: 'AUD-102',
    timestamp: '23:04 IST',
    action: 'Reject',
    incidentId: 'INC-113',
    operator: 'Op. S. Verma',
    before: 'Low · Unreviewed',
    after: 'Rejected (Prank)',
    resultBadge: 'Archived',
    reason: 'Prank',
  },
  {
    id: 'AUD-101',
    timestamp: '22:55 IST',
    action: 'Flagged',
    incidentId: 'INC-107',
    operator: 'Auditor Guard',
    before: 'Raw intake',
    after: 'Suspicious (Prompt injection attempt)',
    resultBadge: 'Suspicious',
  },
];

function loadSeedIncidents(): IncidentCard[] {
  const filePath = path.join(process.cwd(), 'data', 'seed-incidents.json');
  const raw = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(raw) as IncidentCard[];
}

export function loadScenarioMessages(): ScenarioMessage[] {
  const filePath = path.join(process.cwd(), 'data', 'simulate-night-scenario.json');
  const raw = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(raw) as ScenarioMessage[];
}

function createInitialState(): StoreState {
  const seedIncidents = loadSeedIncidents();
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
  const geminiCount = seedIncidents.filter(
    (i) => i.extraction.extractor === 'gemini'
  ).length;
  const fallbackCount = seedIncidents.filter(
    (i) => i.extraction.extractor === 'rule_based_fallback'
  ).length;

  return {
    incidents: seedIncidents,
    auditLog: [...SEED_AUDIT_LOG],
    telemetry: {
      totalMessagesProcessed: seedIncidents.reduce((acc, i) => acc + i.mergedCount, 0),
      geminiCount,
      fallbackCount,
      avgLatencyMs: 640,
      lastError: null,
      lastErrorAt: null,
      geminiConfigured,
    },
    nextIncidentNumber: 115,
    nextMessageNumber: 200,
  };
}

const globalForStore = globalThis as unknown as { __sahayqStore?: StoreState };

function getStateFilePath(): string {
  return path.join(process.cwd(), '.data', 'state.json');
}

function persistState(state: StoreState): void {
  if (process.env.NODE_ENV === 'test' || process.env.VITEST) return;
  try {
    const filePath = getStateFilePath();
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(state, null, 2), 'utf-8');
  } catch {
    // Ignore disk persistence errors in read-only environments
  }
}

function getStore(): StoreState {
  if (globalForStore.__sahayqStore) {
    globalForStore.__sahayqStore.telemetry.geminiConfigured = Boolean(
      process.env.GEMINI_API_KEY?.trim()
    );
    return globalForStore.__sahayqStore;
  }

  if (process.env.NODE_ENV !== 'test' && !process.env.VITEST) {
    try {
      const filePath = getStateFilePath();
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as StoreState;
        parsed.telemetry.geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
        globalForStore.__sahayqStore = parsed;
        return parsed;
      }
    } catch {
      // Fall back to fresh seed
    }
  }

  const initial = createInitialState();
  globalForStore.__sahayqStore = initial;
  return initial;
}

function nowIstString(): string {
  return (
    new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Kolkata',
    }) + ' IST'
  );
}

export function sortIncidents(list: IncidentCard[]): IncidentCard[] {
  return [...list].sort((a, b) => {
    const pDiff = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
    if (pDiff !== 0) return pDiff;
    return b.confidence - a.confidence;
  });
}

export function getIncidents(): IncidentCard[] {
  return sortIncidents(getStore().incidents);
}

export function getAuditLog(): AuditLogEntry[] {
  return [...getStore().auditLog];
}

export function getTelemetry(): PipelineTelemetry {
  return { ...getStore().telemetry };
}

export function getPrompts() {
  return loadPromptVersions();
}

export function resetStore(): void {
  const initial = createInitialState();
  globalForStore.__sahayqStore = initial;
  persistState(initial);
}

export interface AnalyzeMessageItem {
  message: string;
  timestamp?: string;
  sourceChannel?: string;
}

export async function analyzeMessagesInStore(
  items: AnalyzeMessageItem[],
  extractorOptions?: ExtractorOptions
): Promise<{
  results: PipelineRunOutput[];
  incidents: IncidentCard[];
  telemetry: PipelineTelemetry;
}> {
  const store = getStore();
  const results: PipelineRunOutput[] = [];
  const startAll = Date.now();

  for (const item of items) {
    const msgId = `MSG-${store.nextMessageNumber++}`;
    const result = await runFiveStagePipeline({
      rawMessage: item.message,
      messageId: msgId,
      sourceChannel: item.sourceChannel,
      timestamp: item.timestamp,
      existingIncidents: store.incidents,
      nextIncidentNumber: store.nextIncidentNumber,
      extractorOptions,
    });

    if (result.action === 'merged') {
      store.incidents = store.incidents.map((inc) =>
        inc.id === result.incident.id ? result.incident : inc
      );
      store.auditLog.unshift({
        id: `AUD-${Date.now()}-${store.nextMessageNumber}`,
        timestamp: nowIstString(),
        action: 'Analyze',
        incidentId: result.incident.id,
        operator: 'Pipeline Deduper',
        before: `Merged count ${result.incident.mergedCount - 1}`,
        after: `Merged count ${result.incident.mergedCount} (${result.incident.location ?? 'Unknown'})`,
        resultBadge: 'Updated',
      });
    } else {
      store.nextIncidentNumber++;
      store.incidents.unshift(result.incident);

      if (result.incident.extraction.suspicious.flagged) {
        store.auditLog.unshift({
          id: `AUD-${Date.now()}-${store.nextMessageNumber}`,
          timestamp: nowIstString(),
          action: 'Flagged',
          incidentId: result.incident.id,
          operator: 'Auditor Guard',
          before: 'Raw intake',
          after: 'Suspicious (Prompt injection attempt)',
          resultBadge: 'Suspicious',
        });
      } else {
        store.auditLog.unshift({
          id: `AUD-${Date.now()}-${store.nextMessageNumber}`,
          timestamp: nowIstString(),
          action: 'Analyze',
          incidentId: result.incident.id,
          operator: result.usedFallback ? 'Fallback Extractor' : 'Gemini Extractor',
          before: 'Incoming message',
          after: `${result.incident.priority} · ${result.incident.location ?? 'Location unknown'}`,
          resultBadge: 'Queued',
        });
      }
    }

    store.telemetry.totalMessagesProcessed += 1;
    if (result.usedFallback) {
      store.telemetry.fallbackCount += 1;
      if (result.errorReason && !result.errorReason.includes('not configured')) {
        store.telemetry.lastError = result.errorReason;
        store.telemetry.lastErrorAt = nowIstString();
      }
    } else {
      store.telemetry.geminiCount += 1;
    }

    results.push(result);
  }

  const elapsed = Math.max(1, Date.now() - startAll);
  const perMsg = Math.round(elapsed / Math.max(1, items.length));
  store.telemetry.avgLatencyMs = Math.round(
    (store.telemetry.avgLatencyMs + perMsg) / 2
  );

  persistState(store);
  return {
    results,
    incidents: sortIncidents(store.incidents),
    telemetry: { ...store.telemetry },
  };
}

export function confirmIncidentInStore(
  id: string,
  operator = 'Op. On-Duty'
): IncidentCard | null {
  const store = getStore();
  const inc = store.incidents.find((i) => i.id === id);
  if (!inc) return null;

  const beforeStatus = inc.status;
  inc.status = 'confirmed';
  inc.badges = inc.badges.filter((b) => b !== 'Needs human verification');

  store.auditLog.unshift({
    id: `AUD-${Date.now()}`,
    timestamp: nowIstString(),
    action: 'Confirm',
    incidentId: inc.id,
    operator,
    before: beforeStatus,
    after: `Confirmed (${inc.location ?? 'Location unknown'})`,
    resultBadge: 'Verified',
  });

  persistState(store);
  return inc;
}

export interface EditIncidentPatch {
  location: string | null;
  people: string;
  injuries: string;
  resources: string;
}

export function editIncidentInStore(
  id: string,
  patch: EditIncidentPatch,
  operator = 'Op. On-Duty'
): IncidentCard | null {
  const store = getStore();
  const inc = store.incidents.find((i) => i.id === id);
  if (!inc) return null;

  const beforeSummary = `Location: ${inc.location ?? 'Location unknown'}, People: ${inc.people}, Injuries: ${inc.injuries}, Resources: ${inc.resources}`;

  const cleanLoc = patch.location?.trim() ? patch.location.trim() : null;
  inc.location = cleanLoc;
  inc.normalizedLocation = normalizeLocationText(cleanLoc);
  inc.people = patch.people.trim() || inc.people;
  inc.injuries = patch.injuries.trim() || inc.injuries;
  inc.resources = patch.resources.trim() || inc.resources;
  inc.status = 'confirmed';
  inc.badges = inc.badges.filter((b) => b !== 'Needs human verification');
  if (!inc.badges.includes('Edited')) {
    inc.badges.push('Edited');
  }

  const afterSummary = `Location: ${inc.location ?? 'Location unknown'}, People: ${inc.people}, Injuries: ${inc.injuries}, Resources: ${inc.resources}`;

  store.auditLog.unshift({
    id: `AUD-${Date.now()}`,
    timestamp: nowIstString(),
    action: 'Edit',
    incidentId: inc.id,
    operator,
    before: beforeSummary,
    after: `${afterSummary} (Confirmed)`,
    resultBadge: 'Updated',
  });

  persistState(store);
  return inc;
}

export function rejectIncidentInStore(
  id: string,
  reason: RejectReason,
  operator = 'Op. On-Duty'
): IncidentCard | null {
  const store = getStore();
  const inc = store.incidents.find((i) => i.id === id);
  if (!inc) return null;

  const beforeStatus = `${inc.priority} · ${inc.status}`;
  inc.status = 'rejected';
  inc.rejectReason = reason;

  store.auditLog.unshift({
    id: `AUD-${Date.now()}`,
    timestamp: nowIstString(),
    action: 'Reject',
    incidentId: inc.id,
    operator,
    before: beforeStatus,
    after: `Rejected (${reason})`,
    resultBadge: 'Archived',
    reason,
  });

  persistState(store);
  return inc;
}
