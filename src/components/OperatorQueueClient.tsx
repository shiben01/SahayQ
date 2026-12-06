'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertOctagon,
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Clock,
  Columns3,
  Cpu,
  GitMerge,
  Inbox,
  Info,
  List,
  MapPin,
  Mic,
  Pencil,
  ShieldAlert,
  Sparkles,
  UploadCloud,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import type {
  IncidentCard,
  PipelineTelemetry,
  PriorityLevel,
  RejectReason,
} from '@/lib/types';
import { useAppShell } from './AppShellContext';
import { GlobalFooter } from './GlobalFooter';
import { PrototypeBanner } from './PrototypeBanner';
import { PublicHeader } from './PublicHeader';

interface OperatorQueueClientProps {
  initialIncidents: IncidentCard[];
  initialTelemetry: PipelineTelemetry;
}

const PRIORITIES: PriorityLevel[] = ['Critical', 'High', 'Medium', 'Low'];

const PRIORITY_TESTID: Record<PriorityLevel, string> = {
  Critical: 'queue-critical',
  High: 'queue-high',
  Medium: 'queue-medium',
  Low: 'queue-low',
};

function priorityMeta(p: PriorityLevel) {
  if (p === 'Critical') {
    return {
      bg: 'bg-priority-critical-bg',
      text: 'text-on-priority-critical-bg',
      border: 'border-priority-critical/30',
      bar: 'bg-priority-critical',
      Icon: AlertOctagon,
    };
  }
  if (p === 'High') {
    return {
      bg: 'bg-priority-high-bg',
      text: 'text-on-priority-high-bg',
      border: 'border-priority-high/40',
      bar: 'bg-priority-high',
      Icon: AlertTriangle,
    };
  }
  if (p === 'Medium') {
    return {
      bg: 'bg-priority-medium-bg',
      text: 'text-on-priority-medium-bg',
      border: 'border-priority-medium/40',
      bar: 'bg-priority-medium',
      Icon: Clock,
    };
  }
  return {
    bg: 'bg-priority-low-bg',
    text: 'text-on-priority-low-bg',
    border: 'border-priority-low/30',
    bar: 'bg-priority-low',
    Icon: CheckCircle2,
  };
}

export function OperatorQueueClient({
  initialIncidents,
  initialTelemetry,
}: OperatorQueueClientProps) {
  const { t, showToast } = useAppShell();
  const [incidents, setIncidents] = useState<IncidentCard[]>(initialIncidents);
  const [telemetry, setTelemetry] = useState<PipelineTelemetry>(initialTelemetry);

  const [inputTab, setInputTab] = useState<'single' | 'many' | 'csv'>('single');
  const [singleText, setSingleText] = useState('');
  const [manyText, setManyText] = useState('');
  const [csvText, setCsvText] = useState('');
  const [csvFileName, setCsvFileName] = useState<string | null>(null);
  const [micActive, setMicActive] = useState(false);

  const [queueState, setQueueState] = useState<'normal' | 'loading' | 'empty' | 'error'>('normal');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isAnalysing, setIsAnalysing] = useState(false);

  const [filterPriority, setFilterPriority] = useState<'all' | PriorityLevel>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterLang, setFilterLang] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');

  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [editingIncident, setEditingIncident] = useState<IncidentCard | null>(null);
  const [editLocation, setEditLocation] = useState('');
  const [editPeople, setEditPeople] = useState('');
  const [editInjuries, setEditInjuries] = useState('');
  const [editResources, setEditResources] = useState('');

  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState<RejectReason>('Prank');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const counts = useMemo(() => {
    return {
      Critical: incidents.filter((i) => i.priority === 'Critical').length,
      High: incidents.filter((i) => i.priority === 'High').length,
      Medium: incidents.filter((i) => i.priority === 'Medium').length,
      Low: incidents.filter((i) => i.priority === 'Low').length,
      verify: incidents.filter((i) => i.status === 'needs_verification').length,
      rejected: incidents.filter((i) => i.status === 'rejected').length,
    };
  }, [incidents]);

  const filteredIncidents = useMemo(() => {
    return incidents.filter((inc) => {
      if (filterPriority !== 'all' && inc.priority !== filterPriority) return false;
      if (filterStatus !== 'all' && inc.status !== filterStatus) return false;
      if (filterLang !== 'all' && inc.lang !== filterLang) return false;
      return true;
    });
  }, [incidents, filterPriority, filterStatus, filterLang]);

  const topSuggestions = useMemo(() => {
    return incidents
      .filter((i) => i.status !== 'rejected')
      .slice(0, 4);
  }, [incidents]);

  const handleToggleOriginal = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCsvFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    setCsvFileName(file.name);
    showToast(`Loaded ${file.name}`);
  };

  const handleAnalyse = async () => {
    setErrorMessage(null);
    let payload: Record<string, unknown>;

    if (inputTab === 'single') {
      if (!singleText.trim()) {
        showToast('Enter a citizen message first');
        return;
      }
      payload = { mode: 'single', message: singleText };
    } else if (inputTab === 'many') {
      const lines = manyText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length === 0) {
        showToast('Paste at least one message line');
        return;
      }
      payload = { mode: 'many', messages: lines };
    } else {
      if (!csvText.trim()) {
        showToast('Select a CSV file with a "message" column');
        return;
      }
      payload = { mode: 'csv', csvText };
    }

    setIsAnalysing(true);
    setQueueState('loading');

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || 'Analysis failed');
        setQueueState('error');
        return;
      }

      setIncidents(data.incidents);
      if (data.telemetry) setTelemetry(data.telemetry);
      setQueueState('normal');

      if (inputTab === 'single') setSingleText('');
      if (inputTab === 'many') setManyText('');

      const fallbackNote = data.usedFallback ? ' (Fallback mode)' : '';
      showToast(
        `Analysis complete — ${data.processedCount} message(s) processed${fallbackNote}`
      );
    } catch {
      setErrorMessage('Network error while contacting analysis pipeline.');
      setQueueState('error');
    } finally {
      setIsAnalysing(false);
    }
  };

  const handleConfirm = async (id: string) => {
    try {
      const res = await fetch(`/api/incidents/${encodeURIComponent(id)}/confirm`, {
        method: 'POST',
      });
      if (!res.ok) throw new Error('Confirm failed');
      const data = await res.json();
      setIncidents(data.incidents);
      if (data.telemetry) setTelemetry(data.telemetry);
      showToast(`${id} confirmed by operator`);
    } catch {
      showToast(`Failed to confirm ${id}`);
    }
  };

  const openEditDrawer = (inc: IncidentCard) => {
    setEditingIncident(inc);
    setEditLocation(inc.location ?? '');
    setEditPeople(inc.people);
    setEditInjuries(inc.injuries);
    setEditResources(inc.resources);
  };

  const handleSaveEdit = async () => {
    if (!editingIncident) return;
    try {
      const res = await fetch(
        `/api/incidents/${encodeURIComponent(editingIncident.id)}/edit`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            location: editLocation.trim() ? editLocation.trim() : null,
            people: editPeople,
            injuries: editInjuries,
            resources: editResources,
          }),
        }
      );
      if (!res.ok) throw new Error('Edit failed');
      const data = await res.json();
      setIncidents(data.incidents);
      if (data.telemetry) setTelemetry(data.telemetry);
      showToast(`${editingIncident.id} updated and confirmed`);
      setEditingIncident(null);
    } catch {
      showToast('Failed to save incident edits');
    }
  };

  const openRejectModal = (id: string) => {
    setRejectingId(id);
    setRejectReason('Prank');
  };

  const handleConfirmReject = async () => {
    if (!rejectingId) return;
    try {
      const res = await fetch(
        `/api/incidents/${encodeURIComponent(rejectingId)}/reject`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason: rejectReason }),
        }
      );
      if (!res.ok) throw new Error('Reject failed');
      const data = await res.json();
      setIncidents(data.incidents);
      if (data.telemetry) setTelemetry(data.telemetry);
      showToast(`${rejectingId} rejected (${rejectReason})`);
      setRejectingId(null);
    } catch {
      showToast('Failed to reject incident');
    }
  };

  const renderCard = (inc: IncidentCard) => {
    const pm = priorityMeta(inc.priority);
    const PriorityIcon = pm.Icon;
    const isExpanded = Boolean(expandedIds[inc.id]);

    let cardClasses =
      'border rounded-md p-gutter-md shadow-sm flex flex-col gap-gutter-sm transition-colors duration-state-change ';
    if (inc.status === 'needs_verification') {
      cardClasses +=
        'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-priority-high ring-1 ring-priority-high/30';
    } else if (inc.status === 'suspicious') {
      cardClasses +=
        'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-priority-critical hatched-suspicious';
    } else if (inc.status === 'rejected') {
      cardClasses +=
        'bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant';
    } else if (inc.status === 'confirmed') {
      cardClasses +=
        'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-priority-low/50';
    } else {
      cardClasses +=
        'bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-light-outline-variant dark:border-dark-outline-variant';
    }

    return (
      <article
        key={inc.id}
        data-testid={`incident-card-${inc.id}`}
        data-priority={inc.priority}
        className={cardClasses}
      >
        <header className="flex items-start justify-between gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs min-w-0">
            <div className="flex flex-wrap items-center gap-gutter-xs">
              <span
                className={`inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full ${pm.bg} ${pm.text} border ${pm.border} font-label text-label-sm`}
              >
                <PriorityIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{inc.priority}</span>
              </span>
              <span className="px-gutter-sm py-0.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm">
                {inc.lang}
              </span>

              {inc.status === 'confirmed' && (
                <span className="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-priority-low-bg text-on-priority-low-bg font-label text-label-sm">
                  <Check className="w-3 h-3" aria-hidden="true" /> {t.confirmedBtn}
                </span>
              )}
              {inc.status === 'edited' && (
                <span className="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
                  <Pencil className="w-3 h-3" aria-hidden="true" /> Edited
                </span>
              )}
              {inc.status === 'rejected' && (
                <span className="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-light-surface-container text-light-on-surface-variant font-label text-label-sm">
                  Rejected ({inc.rejectReason || 'Invalid'})
                </span>
              )}

              {inc.badges.map((badge) => {
                if (badge === 'Suspicious') {
                  return (
                    <span
                      key={badge}
                      className="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-priority-critical-bg text-on-priority-critical-bg border border-priority-critical/40 font-label text-label-sm"
                    >
                      <ShieldAlert className="w-3 h-3" aria-hidden="true" /> {badge}
                    </span>
                  );
                }
                if (badge === 'Needs human verification') {
                  return (
                    <span
                      key={badge}
                      className="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-priority-high-bg text-on-priority-high-bg border border-priority-high/40 font-label text-label-sm"
                    >
                      <UserCheck className="w-3 h-3" aria-hidden="true" /> {badge}
                    </span>
                  );
                }
                if (badge === 'Fallback mode') {
                  return (
                    <span
                      key={badge}
                      className="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm"
                    >
                      <Cpu className="w-3 h-3" aria-hidden="true" /> {badge}
                    </span>
                  );
                }
                return (
                  <span
                    key={badge}
                    className="inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm"
                  >
                    <GitMerge className="w-3 h-3" aria-hidden="true" /> {badge}
                  </span>
                );
              })}
            </div>
            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface text-balance">
              {inc.title}
            </h3>
          </div>
          <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0 tabular-nums">
            {inc.id}
          </span>
        </header>

        <p className="font-body text-body-sm text-balance px-gutter-sm py-gutter-xs rounded bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border-l-2 border-light-secondary dark:border-dark-secondary">
          {inc.reason}
        </p>

        <div className="flex flex-col gap-gutter-xs">
          {inc.location ? (
            <div className="flex items-center gap-gutter-xs text-light-on-surface dark:text-dark-on-surface">
              <MapPin
                className="w-4 h-4 text-light-secondary dark:text-dark-secondary shrink-0"
                aria-hidden="true"
              />
              <span className="font-body text-body-sm">{inc.location}</span>
            </div>
          ) : (
            <div className="flex items-center gap-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <AlertCircle
                className="w-4 h-4 text-priority-high shrink-0"
                aria-hidden="true"
              />
              <span className="font-body text-body-sm italic">
                {t.locationUnknown}
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-gutter-xs pt-1">
            <span className="px-gutter-sm py-0.5 rounded bg-light-surface-container-low dark:bg-dark-surface-container font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              People: {inc.people}
            </span>
            <span className="px-gutter-sm py-0.5 rounded bg-light-surface-container-low dark:bg-dark-surface-container font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Injuries: {inc.injuries}
            </span>
            <span className="px-gutter-sm py-0.5 rounded bg-light-surface-container-low dark:bg-dark-surface-container font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Needs: {inc.resources}
            </span>
          </div>
        </div>

        {/* Confidence Meter */}
        <div className="flex items-center gap-gutter-sm pt-1">
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Confidence
          </span>
          <div className="flex-1 h-1.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container overflow-hidden">
            <div className={`h-full ${pm.bar}`} style={{ width: `${inc.confidence}%` }} />
          </div>
          <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {inc.confidence}% ({inc.confidenceLabel})
          </span>
        </div>

        {/* Collapsed Original Message (Plain Text Only) */}
        <div className="border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 pt-gutter-xs">
          <button
            type="button"
            data-testid={`toggle-original-${inc.id}`}
            onClick={() => handleToggleOriginal(inc.id)}
            className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-secondary dark:text-dark-secondary hover:underline"
          >
            {isExpanded ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{t.originalMessageMasked}</span>
          </button>
          {isExpanded && (
            <div className="mt-gutter-xs p-gutter-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container-low font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant break-words whitespace-pre-wrap">
              {inc.original}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <footer className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
          <button
            type="button"
            data-testid="card-confirm-btn"
            data-incident-id={inc.id}
            disabled={inc.status === 'confirmed'}
            onClick={() => handleConfirm(inc.id)}
            className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded font-label text-label-lg transition-opacity duration-state-change ${
              inc.status === 'confirmed'
                ? 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant cursor-not-allowed'
                : 'bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary hover:opacity-90'
            }`}
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>{inc.status === 'confirmed' ? t.confirmedBtn : t.confirmBtn}</span>
          </button>

          <div className="flex items-center gap-gutter-xs">
            <button
              type="button"
              data-testid="card-edit-btn"
              data-incident-id={inc.id}
              onClick={() => openEditDrawer(inc)}
              className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container font-label text-label-lg"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.editBtn}</span>
            </button>
            <button
              type="button"
              data-testid="card-reject-btn"
              data-incident-id={inc.id}
              onClick={() => openRejectModal(inc.id)}
              className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container hover:opacity-90 font-label text-label-lg"
            >
              <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.rejectBtn}</span>
            </button>
          </div>
        </footer>
      </article>
    );
  };

  return (
    <div className="min-h-screen flex flex-col">
      <PrototypeBanner />
      <PublicHeader activePath="/" />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-gutter-md lg:px-gutter-lg py-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left Column: Input Panel (3 cols on lg) */}
        <section
          aria-labelledby="input-panel-heading"
          className="lg:col-span-3 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <h1
              id="input-panel-heading"
              className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface"
            >
              {t.incomingMessages}
            </h1>
            {telemetry.geminiConfigured ? (
              <span className="font-label text-label-sm px-gutter-sm py-0.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container">
                {t.liveIntake}
              </span>
            ) : (
              <span
                data-testid="demo-mode-badge"
                className="font-label text-label-sm px-gutter-sm py-0.5 rounded-full bg-priority-high-bg text-on-priority-high-bg border border-priority-high/30"
              >
                {t.demoModeFallback}
              </span>
            )}
          </div>

          {/* Input Tabs */}
          <div
            role="tablist"
            aria-label="Message input method"
            className="grid grid-cols-3 gap-1 p-1 rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
          >
            {(
              [
                { id: 'single', label: t.tabSingle, testId: 'tab-single' },
                { id: 'many', label: t.tabMany, testId: 'tab-many' },
                { id: 'csv', label: t.tabCsv, testId: 'tab-csv' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                data-testid={tab.testId}
                aria-selected={inputTab === tab.id}
                onClick={() => setInputTab(tab.id)}
                className={
                  inputTab === tab.id
                    ? 'input-tab px-gutter-xs py-gutter-xs rounded-sm bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface shadow-sm font-label text-label-md text-center'
                    : 'input-tab px-gutter-xs py-gutter-xs rounded-sm text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-md text-center'
                }
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Panel: Single Message */}
          {inputTab === 'single' && (
            <div className="flex flex-col gap-gutter-sm">
              <label
                htmlFor="single-msg-input"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                {t.citizenMessageLabel}
              </label>
              <textarea
                id="single-msg-input"
                data-testid="single-msg-input"
                rows={4}
                value={singleText}
                onChange={(e) => setSingleText(e.target.value)}
                placeholder="bhai paani ghar me ghus gaya, 3 log phase hain 🙏 jaldi"
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-sm py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus:border-light-secondary dark:focus:border-dark-secondary focus:outline-none focus:ring-2 focus:ring-light-secondary/30"
              />
              <div className="flex items-center justify-between gap-gutter-sm">
                <button
                  type="button"
                  data-testid="mic-btn"
                  onClick={() => {
                    setMicActive((v) => !v);
                    if (!micActive) showToast('Voice input active (prototype)');
                  }}
                  className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high font-label text-label-md transition-colors duration-state-change"
                >
                  <Mic
                    className="w-4 h-4 text-light-secondary dark:text-dark-secondary"
                    aria-hidden="true"
                  />
                  <span>{micActive ? t.listening : t.voiceInput}</span>
                </button>
                <button
                  type="button"
                  data-testid="insert-sample-btn"
                  onClick={() =>
                    setSingleText(
                      'Rampur school road par 5ft paani hai, 6 log chhat par phase hain, boat bhejo jaldi'
                    )
                  }
                  className="font-label text-label-md text-light-secondary dark:text-dark-secondary hover:underline"
                >
                  {t.insertSample}
                </button>
              </div>
            </div>
          )}

          {/* Tab Panel: Paste Many */}
          {inputTab === 'many' && (
            <div className="flex flex-col gap-gutter-sm">
              <label
                htmlFor="many-msg-input"
                className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface"
              >
                {t.onePerLineLabel}
              </label>
              <textarea
                id="many-msg-input"
                data-testid="many-msg-input"
                rows={5}
                value={manyText}
                onChange={(e) => setManyText(e.target.value)}
                placeholder={
                  'Rampur school road paani bhar gaya, boat chahiye\ndada amar maa diabetic, insulin sesh hoye geche Ward 7\nPower line down near Kestopur bridge'
                }
                className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-sm py-gutter-sm font-body text-body-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus:border-light-secondary focus:outline-none focus:ring-2 focus:ring-light-secondary/30"
              />
            </div>
          )}

          {/* Tab Panel: Upload CSV */}
          {inputTab === 'csv' && (
            <div className="flex flex-col gap-gutter-sm">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="cursor-pointer border-2 border-dashed border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md text-center bg-light-surface-container-low/60 dark:bg-dark-surface-container-low/60 flex flex-col items-center gap-gutter-xs hover:border-light-secondary"
              >
                <UploadCloud
                  className="w-6 h-6 text-light-secondary dark:text-dark-secondary"
                  aria-hidden="true"
                />
                <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  {csvFileName ? `Selected: ${csvFileName}` : t.dropCsv}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {t.csvHint}
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  data-testid="csv-file-input"
                  onChange={handleCsvFileChange}
                  className="sr-only"
                />
              </div>
            </div>
          )}

          {/* Primary Analyse Button */}
          <button
            type="button"
            data-testid="analyse-btn"
            disabled={isAnalysing}
            onClick={handleAnalyse}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary hover:opacity-90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary focus-visible:ring-offset-2 transition-opacity duration-state-change"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span className="font-label text-label-lg">
              {isAnalysing ? t.analysing : t.analyseMessages}
            </span>
          </button>

          {/* UI State Preview Switcher */}
          <div className="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider">
              {t.queueStatePreview}
            </span>
            <div className="flex flex-wrap gap-1">
              {(
                [
                  { state: 'normal', label: `Active (${incidents.length})` },
                  { state: 'loading', label: 'Loading' },
                  { state: 'empty', label: 'Empty' },
                  { state: 'error', label: 'Error' },
                ] as const
              ).map((item) => (
                <button
                  key={item.state}
                  type="button"
                  data-testid={`state-preview-${item.state}`}
                  onClick={() => setQueueState(item.state)}
                  className={
                    queueState === item.state
                      ? 'px-gutter-sm py-1 rounded text-label-sm font-label bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:opacity-80'
                      : 'px-gutter-sm py-1 rounded text-label-sm font-label bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant hover:opacity-80'
                  }
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Center Column: Action Queue (6 cols on lg) */}
        <section
          aria-labelledby="queue-heading"
          data-testid="priority-queue"
          className="lg:col-span-6 flex flex-col gap-gutter-md min-w-0"
        >
          {/* Summary Strip */}
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md shadow-sm flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-priority-critical-bg text-on-priority-critical-bg border border-priority-critical/30 tabular-nums">
                <AlertOctagon className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="font-label text-label-md">
                  Critical: <strong data-testid="count-critical">{counts.Critical}</strong>
                </span>
              </span>
              <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-priority-high-bg text-on-priority-high-bg border border-priority-high/40 tabular-nums">
                <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="font-label text-label-md">
                  High: <strong data-testid="count-high">{counts.High}</strong>
                </span>
              </span>
              <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-priority-medium-bg text-on-priority-medium-bg border border-priority-medium/40 tabular-nums">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="font-label text-label-md">
                  Medium: <strong data-testid="count-medium">{counts.Medium}</strong>
                </span>
              </span>
              <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-priority-low-bg text-on-priority-low-bg border border-priority-low/30 tabular-nums">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="font-label text-label-md">
                  Low: <strong data-testid="count-low">{counts.Low}</strong>
                </span>
              </span>
            </div>
            <div className="flex items-center gap-gutter-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              <span className="font-label text-label-md">
                {t.needsVerificationLabel}:{' '}
                <strong
                  data-testid="count-verify"
                  className="text-light-on-surface dark:text-dark-on-surface"
                >
                  {counts.verify}
                </strong>
              </span>
              <span className="font-label text-label-md">
                {t.rejectedLabel}:{' '}
                <strong
                  data-testid="count-rejected"
                  className="text-light-on-surface dark:text-dark-on-surface"
                >
                  {counts.rejected}
                </strong>
              </span>
            </div>
          </div>

          {/* Filter, Sort & View Toggle Bar */}
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <h2 id="queue-heading" className="sr-only">
                Action Queue
              </h2>
              <select
                data-testid="filter-priority"
                value={filterPriority}
                onChange={(e) =>
                  setFilterPriority(e.target.value as 'all' | PriorityLevel)
                }
                aria-label="Filter by priority"
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest px-gutter-sm py-gutter-xs font-label text-label-md text-light-on-surface dark:text-dark-on-surface focus:border-light-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary"
              >
                <option value="all">{t.allPriorities}</option>
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>

              <select
                data-testid="filter-status"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                aria-label="Filter by status"
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest px-gutter-sm py-gutter-xs font-label text-label-md text-light-on-surface dark:text-dark-on-surface focus:border-light-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary"
              >
                <option value="all">{t.allStatuses}</option>
                <option value="needs_verification">Needs verification</option>
                <option value="confirmed">Confirmed</option>
                <option value="suspicious">Suspicious</option>
                <option value="rejected">Rejected</option>
              </select>

              <select
                data-testid="filter-lang"
                value={filterLang}
                onChange={(e) => setFilterLang(e.target.value)}
                aria-label="Filter by language"
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest px-gutter-sm py-gutter-xs font-label text-label-md text-light-on-surface dark:text-dark-on-surface focus:border-light-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary"
              >
                <option value="all">{t.allLanguages}</option>
                <option value="HI">Hindi (HI)</option>
                <option value="BN">Bengali (BN)</option>
                <option value="EN">English (EN)</option>
                <option value="Mixed">Mixed</option>
              </select>
            </div>

            <div
              role="group"
              aria-label="Queue layout"
              className="inline-flex items-center rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-0.5"
            >
              <button
                type="button"
                data-testid="view-list-btn"
                onClick={() => setViewMode('list')}
                className={
                  viewMode === 'list'
                    ? 'inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-sm bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface shadow-sm font-label text-label-md'
                    : 'inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-sm text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-md'
                }
              >
                <List className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.sortedList}</span>
              </button>
              <button
                type="button"
                data-testid="view-kanban-btn"
                onClick={() => setViewMode('kanban')}
                className={
                  viewMode === 'kanban'
                    ? 'inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-sm bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface shadow-sm font-label text-label-md'
                    : 'inline-flex items-center gap-gutter-xs px-gutter-sm py-1 rounded-sm text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-md'
                }
              >
                <Columns3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.kanban}</span>
              </button>
            </div>
          </div>

          {/* Queue Body */}
          {queueState === 'loading' && (
            <div data-testid="queue-loading" className="flex flex-col gap-gutter-md">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm animate-pulse"
                >
                  <div className="h-4 w-24 rounded bg-light-surface-container dark:bg-dark-surface-container" />
                  <div className="h-5 w-3/4 rounded bg-light-surface-container dark:bg-dark-surface-container" />
                  <div className="h-10 w-full rounded bg-light-surface-container-low dark:bg-dark-surface-container-low" />
                </div>
              ))}
            </div>
          )}

          {queueState === 'empty' && (
            <div
              data-testid="queue-empty"
              className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-gutter-sm"
            >
              <Inbox
                className="w-10 h-10 text-light-on-surface-variant dark:text-dark-on-surface-variant"
                aria-hidden="true"
              />
              <h3 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                {t.noIncidentsInQueue}
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
                {t.noIncidentsInQueueDesc}
              </p>
            </div>
          )}

          {queueState === 'error' && (
            <div
              role="alert"
              data-testid="queue-error"
              className="bg-light-error-container dark:bg-dark-error-container border border-light-error/40 rounded-md p-gutter-lg flex items-start gap-gutter-md"
            >
              <AlertOctagon
                className="w-6 h-6 text-light-on-error-container dark:text-dark-on-error-container shrink-0"
                aria-hidden="true"
              />
              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-headline-sm text-light-on-error-container dark:text-dark-on-error-container">
                  {t.extractorUnavailable}
                </h3>
                <p className="font-body text-body-md text-light-on-error-container dark:text-dark-on-error-container">
                  {errorMessage ||
                    'Primary model timed out. Switch to deterministic fallback rules or retry analysis.'}
                </p>
                <button
                  type="button"
                  data-testid="retry-queue-btn"
                  onClick={() => setQueueState('normal')}
                  className="self-start mt-gutter-xs px-gutter-md py-gutter-xs rounded bg-light-error text-light-on-error font-label text-label-md"
                >
                  {t.retryQueue}
                </button>
              </div>
            </div>
          )}

          {queueState === 'normal' && (
            <div
              className={
                viewMode === 'list'
                  ? 'flex flex-col gap-gutter-md'
                  : 'grid grid-cols-1 md:grid-cols-2 gap-gutter-md'
              }
            >
              {PRIORITIES.map((priority) => {
                const items = filteredIncidents
                  .filter((i) => i.priority === priority)
                  .sort((a, b) => b.confidence - a.confidence);
                const pm = priorityMeta(priority);
                return (
                  <div
                    key={priority}
                    data-testid={PRIORITY_TESTID[priority]}
                    className="bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-sm flex flex-col gap-gutter-sm"
                  >
                    <div className="flex items-center justify-between px-gutter-xs py-1">
                      <span
                        className={`inline-flex items-center gap-1.5 font-title text-title-sm ${pm.text}`}
                      >
                        <span className={`w-2.5 h-2.5 rounded-full ${pm.bar}`} />
                        <span>{priority}</span>
                      </span>
                      <span
                        data-testid={`${PRIORITY_TESTID[priority]}-count`}
                        className="px-gutter-sm py-0.5 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-sm tabular-nums"
                      >
                        {items.length}
                      </span>
                    </div>

                    {items.length > 0 ? (
                      <div className="flex flex-col gap-gutter-sm">
                        {items.map(renderCard)}
                      </div>
                    ) : (
                      <div
                        data-testid={`${PRIORITY_TESTID[priority]}-empty`}
                        className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-dashed border-light-outline-variant dark:border-dark-outline-variant rounded p-gutter-md text-center flex flex-col items-center gap-gutter-xs"
                      >
                        <Inbox
                          className="w-5 h-5 text-light-on-surface-variant dark:text-dark-on-surface-variant"
                          aria-hidden="true"
                        />
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          No {priority} incidents in queue
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column: Suggestions Panel (3 cols on lg) */}
        <aside
          aria-labelledby="suggestions-heading"
          data-testid="suggestions-panel"
          className="lg:col-span-3 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col gap-gutter-md"
        >
          <div className="flex flex-col gap-gutter-xs pb-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant">
            <div className="flex items-center gap-gutter-xs">
              <ClipboardList
                className="w-4 h-4 text-light-secondary dark:text-dark-secondary shrink-0"
                aria-hidden="true"
              />
              <h2
                id="suggestions-heading"
                className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface"
              >
                {t.suggestedResponseTitle}
              </h2>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t.suggestedResponseSub}
            </p>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            {topSuggestions.map((inc) => {
              const pm = priorityMeta(inc.priority);
              return (
                <div
                  key={inc.id}
                  data-testid={`suggestion-card-${inc.id}`}
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container-low/60 p-gutter-sm flex flex-col gap-gutter-xs"
                >
                  <div className="flex items-center justify-between gap-gutter-xs">
                    <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {inc.id}
                    </span>
                    <span
                      className={`px-gutter-sm py-0.5 rounded-full ${pm.bg} ${pm.text} font-label text-label-sm`}
                    >
                      {inc.priority}
                    </span>
                  </div>
                  <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                    {inc.location ?? `${t.locationUnknown} — ${inc.title}`}
                    {inc.mergedCount > 1 ? ` (Merged ×${inc.mergedCount})` : ''}
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                    <strong>Suggested:</strong> {inc.suggestion.teams}
                  </p>
                  <div className="flex items-center gap-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1">
                    <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="font-label text-label-sm">
                      Suggestion only, not dispatched
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </main>

      <GlobalFooter subtitle="Control Room UI" />

      {/* Edit Side Drawer */}
      {editingIncident && (
        <div
          data-testid="edit-drawer"
          className="fixed inset-0 z-40 bg-navy-header/50 flex justify-end"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-drawer-title"
            className="w-full max-w-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest h-full border-l border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg flex flex-col justify-between overflow-y-auto shadow-lg"
          >
            <div className="flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between pb-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant">
                <h2
                  id="edit-drawer-title"
                  className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface"
                >
                  Edit incident details
                </h2>
                <button
                  type="button"
                  data-testid="edit-close-btn"
                  onClick={() => setEditingIncident(null)}
                  aria-label="Close drawer"
                  className="p-gutter-xs rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Verified location
                </span>
                <input
                  data-testid="edit-location-input"
                  type="text"
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  placeholder="Leave blank for Location unknown"
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-sm py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  People affected
                </span>
                <input
                  data-testid="edit-people-input"
                  type="text"
                  value={editPeople}
                  onChange={(e) => setEditPeople(e.target.value)}
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-sm py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Injuries / medical
                </span>
                <input
                  data-testid="edit-injuries-input"
                  type="text"
                  value={editInjuries}
                  onChange={(e) => setEditInjuries(e.target.value)}
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-sm py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Resources needed
                </span>
                <input
                  data-testid="edit-resources-input"
                  type="text"
                  value={editResources}
                  onChange={(e) => setEditResources(e.target.value)}
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-sm py-gutter-sm font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
                />
              </label>
            </div>

            <div className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-end gap-gutter-sm">
              <button
                type="button"
                data-testid="edit-cancel-btn"
                onClick={() => setEditingIncident(null)}
                className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="edit-save-btn"
                onClick={handleSaveEdit}
                className="px-gutter-md py-gutter-sm rounded bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary font-label text-label-lg"
              >
                Save and confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectingId && (
        <div
          data-testid="reject-modal"
          className="fixed inset-0 z-50 bg-navy-header/50 flex items-center justify-center p-gutter-md"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reject-modal-title"
            className="w-full max-w-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-lg flex flex-col gap-gutter-md"
          >
            <h2
              id="reject-modal-title"
              className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface"
            >
              Reject incident
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Select a reason to log in the audit trail:
            </p>
            <div className="flex flex-col gap-gutter-xs">
              {(
                [
                  { value: 'Prank', label: 'Prank' },
                  { value: 'Spam', label: 'Spam' },
                  { value: 'Invalid', label: 'Invalid / Non-emergency' },
                  { value: 'Duplicate', label: 'Duplicate' },
                ] as const
              ).map((opt) => (
                <label
                  key={opt.value}
                  className="flex items-center gap-gutter-sm p-gutter-xs rounded hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container cursor-pointer"
                >
                  <input
                    type="radio"
                    name="reject-reason"
                    data-testid={`reject-reason-${opt.value.toLowerCase()}`}
                    value={opt.value}
                    checked={rejectReason === opt.value}
                    onChange={() => setRejectReason(opt.value)}
                    className="text-light-secondary"
                  />
                  <span className="font-body text-body-md">{opt.label}</span>
                </label>
              ))}
            </div>
            <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm">
              <button
                type="button"
                data-testid="reject-cancel-btn"
                onClick={() => setRejectingId(null)}
                className="px-gutter-md py-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="reject-confirm-btn"
                onClick={handleConfirmReject}
                className="px-gutter-md py-gutter-xs rounded bg-light-error text-light-on-error font-label text-label-lg"
              >
                Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
