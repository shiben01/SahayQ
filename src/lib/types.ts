export type PriorityLevel = 'Critical' | 'High' | 'Medium' | 'Low';
export type IncidentStatus =
  | 'default'
  | 'needs_verification'
  | 'confirmed'
  | 'edited'
  | 'suspicious'
  | 'rejected';

export type RejectReason = 'Prank' | 'Spam' | 'Invalid' | 'Duplicate';
export type UiLanguage = 'EN' | 'HI' | 'BN';
export type LangTag = 'EN' | 'HI' | 'BN' | 'Mixed';

export interface ExtractionLocation {
  text: string | null;
  normalized: string | null;
  evidence_quote: string | null;
}

export interface ExtractionResult {
  schema_version: '1.0';
  message_id: string;
  language: 'en' | 'hi' | 'bn' | 'hinglish' | 'banglish' | 'mixed' | 'unknown';
  location: ExtractionLocation;
  people_affected: number | null;
  people_trapped: number | null;
  injuries: 'none' | 'mentioned' | 'severe' | 'unknown';
  vulnerable_groups: string[];
  hazards: string[];
  resources_needed: string[];
  urgency_signals: string[];
  contact_present: boolean;
  suspicious: {
    flagged: boolean;
    reason: string | null;
  };
  confidence: number;
  needs_human_verification: boolean;
  verification_reasons: string[];
  reason: string;
  extractor: 'gemini' | 'rule_based_fallback';
}

export interface IncidentSuggestion {
  teams: string;
  label: 'Suggestion only, not dispatched';
}

export interface IncidentCard {
  id: string;
  priority: PriorityLevel;
  title: string;
  reason: string;
  location: string | null;
  normalizedLocation: string | null;
  people: string;
  injuries: string;
  resources: string;
  confidence: number; // 0..100
  confidenceLabel: 'High' | 'Medium' | 'Low';
  lang: LangTag;
  badges: string[];
  status: IncidentStatus;
  rejectReason?: RejectReason;
  original: string;
  timestamp: string;
  sourceChannel?: string;
  mergedCount: number;
  mergedMessageIds: string[];
  suggestion: IncidentSuggestion;
  extraction: ExtractionResult;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: 'Confirm' | 'Edit' | 'Reject' | 'Flagged' | 'Analyze' | 'Reset';
  incidentId: string;
  operator: string;
  before: string;
  after: string;
  resultBadge: 'Verified' | 'Updated' | 'Archived' | 'Suspicious' | 'Queued' | 'Reset';
  reason?: string;
}

export interface PipelineTelemetry {
  totalMessagesProcessed: number;
  geminiCount: number;
  fallbackCount: number;
  avgLatencyMs: number;
  lastError: string | null;
  lastErrorAt: string | null;
  geminiConfigured: boolean;
}

export interface PromptVersionMeta {
  stage: string;
  version: string;
  lastUpdated: string;
  description: string;
  systemPrompt: string;
}

export interface ScenarioMessage {
  id: string;
  time: string;
  source: string;
  lang: LangTag;
  message: string;
}
