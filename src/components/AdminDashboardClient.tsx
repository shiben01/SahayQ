'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  ArrowLeft,
  Check,
  Download,
  Eye,
  FileCode2,
  History,
  LayoutDashboard,
  ListFilter,
  LogOut,
  Moon,
  Pencil,
  Settings,
  ShieldAlert,
  Sun,
  Table,
  X,
  XCircle,
} from 'lucide-react';
import type {
  AuditLogEntry,
  IncidentCard,
  PipelineTelemetry,
  PriorityLevel,
  PromptVersionMeta,
  RejectReason,
} from '@/lib/types';
import { useAppShell } from './AppShellContext';
import { GlobalFooter } from './GlobalFooter';
import { PrototypeBanner } from './PrototypeBanner';

type AdminTab =
  | 'overview'
  | 'incidents'
  | 'audit'
  | 'flagged'
  | 'health'
  | 'prompts'
  | 'export'
  | 'settings';

interface AdminDashboardClientProps {
  initialIncidents: IncidentCard[];
  initialAuditLog: AuditLogEntry[];
  initialTelemetry: PipelineTelemetry;
  promptVersions: PromptVersionMeta[];
}

export function AdminDashboardClient({
  initialIncidents,
  initialAuditLog,
  initialTelemetry,
  promptVersions,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const { dark, toggleTheme, showToast } = useAppShell();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [incidents, setIncidents] = useState<IncidentCard[]>(initialIncidents);
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>(initialAuditLog);
  const [telemetry, setTelemetry] = useState<PipelineTelemetry>(initialTelemetry);

  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'all' | PriorityLevel>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [detailIncident, setDetailIncident] = useState<IncidentCard | null>(null);
  const [editingIncident, setEditingIncident] = useState<IncidentCard | null>(null);
  const [editLocation, setEditLocation] = useState('');
  const [editPeople, setEditPeople] = useState('');
  const [editInjuries, setEditInjuries] = useState('');
  const [editResources, setEditResources] = useState('');

  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState<RejectReason>('Prank');

  const [resetModalOpen, setResetModalOpen] = useState(false);

  const refreshOverview = async () => {
    const res = await fetch('/api/admin/overview');
    if (res.ok) {
      const data = await res.json();
      setIncidents(data.incidents);
      setAuditLog(data.auditLog);
      setTelemetry(data.telemetry);
    }
  };

  const stats = useMemo(() => {
    const total = incidents.length || 1;
    const critical = incidents.filter((i) => i.priority === 'Critical').length;
    const high = incidents.filter((i) => i.priority === 'High').length;
    const medium = incidents.filter((i) => i.priority === 'Medium').length;
    const low = incidents.filter((i) => i.priority === 'Low').length;
    const verify = incidents.filter((i) => i.status === 'needs_verification').length;
    const suspicious = incidents.filter((i) => i.status === 'suspicious').length;
    const rejected = incidents.filter((i) => i.status === 'rejected').length;
    const avgConf = incidents.reduce((sum, i) => sum + i.confidence, 0) / total;

    const totalEx = Math.max(1, telemetry.geminiCount + telemetry.fallbackCount);
    const geminiPct = ((telemetry.geminiCount / totalEx) * 100).toFixed(1);
    const fallbackPct = ((telemetry.fallbackCount / totalEx) * 100).toFixed(1);

    const langPcts = {
      EN: Math.round((incidents.filter((i) => i.lang === 'EN').length / total) * 100),
      HI: Math.round((incidents.filter((i) => i.lang === 'HI').length / total) * 100),
      BN: Math.round((incidents.filter((i) => i.lang === 'BN').length / total) * 100),
      Mixed: Math.round((incidents.filter((i) => i.lang === 'Mixed').length / total) * 100),
    };

    const pct = (n: number) => Math.round((n / total) * 100);
    const circ = 283;
    const segC = Math.round((critical / total) * circ);
    const segH = Math.round((high / total) * circ);
    const segM = Math.round((medium / total) * circ);
    const segL = Math.max(0, circ - segC - segH - segM);

    return {
      critical,
      high,
      medium,
      low,
      verifyPct: ((verify / total) * 100).toFixed(1),
      suspicious,
      rejected,
      avgConf: avgConf.toFixed(1),
      geminiPct,
      fallbackPct,
      langPcts,
      priorityPcts: {
        Critical: pct(critical),
        High: pct(high),
        Medium: pct(medium),
        Low: pct(low),
      },
      donut: { segC, segH, segM, segL, circ },
    };
  }, [incidents, telemetry]);

  const filteredIncidents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return incidents.filter((i) => {
      if (priorityFilter !== 'all' && i.priority !== priorityFilter) return false;
      if (statusFilter !== 'all' && i.status !== statusFilter) return false;
      if (!q) return true;
      return (
        i.id.toLowerCase().includes(q) ||
        i.title.toLowerCase().includes(q) ||
        (i.location ?? '').toLowerCase().includes(q)
      );
    });
  }, [incidents, searchQuery, priorityFilter, statusFilter]);

  const flaggedItems = useMemo(
    () => incidents.filter((i) => i.status === 'suspicious' || i.extraction.suspicious.flagged),
    [incidents]
  );

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  };

  const handleConfirmIncident = async (id: string) => {
    const res = await fetch(`/api/incidents/${encodeURIComponent(id)}/confirm`, {
      method: 'POST',
    });
    if (res.ok) {
      await refreshOverview();
      showToast(`${id} confirmed by admin`);
    }
  };

  const openEditModal = (inc: IncidentCard) => {
    setEditingIncident(inc);
    setEditLocation(inc.location ?? '');
    setEditPeople(inc.people);
    setEditInjuries(inc.injuries);
    setEditResources(inc.resources);
  };

  const handleSaveEdit = async () => {
    if (!editingIncident) return;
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
    if (res.ok) {
      await refreshOverview();
      showToast(`${editingIncident.id} updated and confirmed`);
      setEditingIncident(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectingId) return;
    const res = await fetch(
      `/api/incidents/${encodeURIComponent(rejectingId)}/reject`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: rejectReason }),
      }
    );
    if (res.ok) {
      await refreshOverview();
      showToast(`${rejectingId} rejected (${rejectReason})`);
      setRejectingId(null);
    }
  };

  const handleResetDemo = async () => {
    const res = await fetch('/api/admin/reset', { method: 'POST' });
    if (res.ok) {
      await refreshOverview();
      setResetModalOpen(false);
      showToast('Demo data reset');
    }
  };

  const handleExportCsv = () => {
    window.location.href = '/api/admin/export';
    showToast(`CSV export prepared (${incidents.length} masked incidents)`);
  };

  const navItems: Array<{ id: AdminTab; label: string; Icon: React.ElementType }> = [
    { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
    { id: 'incidents', label: 'Incidents', Icon: Table },
    { id: 'audit', label: 'Audit Log', Icon: History },
    { id: 'flagged', label: 'Flagged Items', Icon: ShieldAlert },
    { id: 'health', label: 'Pipeline Health', Icon: Activity },
    { id: 'prompts', label: 'Prompt Versions', Icon: FileCode2 },
    { id: 'export', label: 'Export', Icon: Download },
    { id: 'settings', label: 'Settings', Icon: Settings },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <PrototypeBanner />

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Left Navy Sidebar */}
        <aside
          aria-label="Admin navigation"
          className="w-full lg:w-64 bg-navy-header text-on-navy-header border-b lg:border-b-0 lg:border-r border-dark-outline-variant/40 flex flex-col justify-between shrink-0"
        >
          <div className="p-gutter-md flex flex-col gap-gutter-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-gutter-sm">
                <span className="w-8 h-8 rounded bg-light-secondary flex items-center justify-center text-light-on-secondary">
                  <ListFilter className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <span className="font-headline text-headline-sm block">SahayQ Admin</span>
                  <span className="font-label text-label-sm text-on-navy-header/70 block">
                    Control Room Ops
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle dark mode"
                className="p-gutter-xs rounded border border-dark-outline-variant/60 text-on-navy-header hover:bg-dark-surface-container"
              >
                {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>

            <nav className="flex flex-row lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
              {navItems.map((item) => {
                const NavIcon = item.Icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`admin-tab-${item.id}`}
                    onClick={() => setActiveTab(item.id)}
                    className={
                      active
                        ? 'admin-nav-btn flex items-center gap-gutter-sm px-gutter-sm py-gutter-sm rounded bg-light-secondary text-light-on-secondary font-label text-label-md whitespace-nowrap'
                        : 'admin-nav-btn flex items-center gap-gutter-sm px-gutter-sm py-gutter-sm rounded text-on-navy-header/80 hover:bg-dark-surface-container font-label text-label-md whitespace-nowrap'
                    }
                  >
                    <NavIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="p-gutter-md border-t border-dark-outline-variant/40 hidden lg:flex flex-col gap-1">
            <Link
              href="/"
              data-testid="admin-sidebar-back-link"
              className="w-full flex items-center gap-gutter-sm px-gutter-sm py-gutter-sm rounded text-on-navy-header/80 hover:bg-dark-surface-container font-label text-label-md"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to app</span>
            </Link>
            <button
              type="button"
              data-testid="admin-logout-btn"
              onClick={handleLogout}
              className="w-full flex items-center gap-gutter-sm px-gutter-sm py-gutter-sm rounded text-on-navy-header/80 hover:bg-dark-surface-container font-label text-label-md"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        </aside>

        {/* Main Content Panels */}
        <main className="flex-1 p-gutter-lg max-w-[1200px] flex flex-col gap-gutter-lg min-w-0">
          {/* Admin Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant">
            <Link
              href="/"
              data-testid="admin-back-to-app-link"
              className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container font-label text-label-md"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to app</span>
            </Link>
            <button
              type="button"
              data-testid="admin-header-logout-btn"
              onClick={handleLogout}
              className="lg:hidden inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>

          {activeTab === 'overview' && (
            <section data-testid="admin-panel-overview" className="flex flex-col gap-gutter-lg">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <div>
                  <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                    Control Room Overview
                  </h1>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Shift metrics for active disaster intake (live pipeline telemetry).
                  </p>
                </div>
                <span className="px-gutter-sm py-1 rounded-full bg-priority-low-bg text-on-priority-low-bg font-label text-label-sm">
                  Pipeline Operational
                </span>
              </div>

              {/* KPI Cards */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-gutter-md">
                <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md shadow-sm">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Messages processed
                  </span>
                  <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums mt-1">
                    {telemetry.totalMessagesProcessed}
                  </p>
                </div>
                <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md shadow-sm">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Critical / High
                  </span>
                  <p className="font-headline text-headline-lg text-priority-critical tabular-nums mt-1">
                    {stats.critical} / {stats.high}
                  </p>
                </div>
                <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md shadow-sm">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Needs verification
                  </span>
                  <p className="font-headline text-headline-lg text-on-priority-high-bg dark:text-priority-high tabular-nums mt-1">
                    {stats.verifyPct}%
                  </p>
                </div>
                <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md shadow-sm">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Fallback mode
                  </span>
                  <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums mt-1">
                    {stats.fallbackPct}%
                  </p>
                </div>
                <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md shadow-sm">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Suspicious / Rejected
                  </span>
                  <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums mt-1">
                    {stats.suspicious} / {stats.rejected}
                  </p>
                </div>
                <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md shadow-sm">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Avg confidence
                  </span>
                  <p className="font-headline text-headline-lg text-on-priority-low-bg dark:text-priority-low tabular-nums mt-1">
                    {stats.avgConf}%
                  </p>
                </div>
              </div>

              {/* 3 Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-md">
                <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col gap-gutter-md">
                  <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Incidents by priority
                  </h2>
                  <div className="flex items-center justify-around gap-gutter-md">
                    <svg viewBox="0 0 120 120" className="w-32 h-32">
                      <circle
                        cx="60"
                        cy="60"
                        r="45"
                        fill="none"
                        stroke="#D92D20"
                        strokeWidth="18"
                        strokeDasharray={`${stats.donut.segC} ${stats.donut.circ - stats.donut.segC}`}
                        strokeDashoffset="0"
                      />
                      <circle
                        cx="60"
                        cy="60"
                        r="45"
                        fill="none"
                        stroke="#F79009"
                        strokeWidth="18"
                        strokeDasharray={`${stats.donut.segH} ${stats.donut.circ - stats.donut.segH}`}
                        strokeDashoffset={-stats.donut.segC}
                      />
                      <circle
                        cx="60"
                        cy="60"
                        r="45"
                        fill="none"
                        stroke="#EAB308"
                        strokeWidth="18"
                        strokeDasharray={`${stats.donut.segM} ${stats.donut.circ - stats.donut.segM}`}
                        strokeDashoffset={-(stats.donut.segC + stats.donut.segH)}
                      />
                      <circle
                        cx="60"
                        cy="60"
                        r="45"
                        fill="none"
                        stroke="#12B76A"
                        strokeWidth="18"
                        strokeDasharray={`${stats.donut.segL} ${stats.donut.circ - stats.donut.segL}`}
                        strokeDashoffset={-(stats.donut.segC + stats.donut.segH + stats.donut.segM)}
                      />
                    </svg>
                    <div className="flex flex-col gap-1 font-label text-label-md tabular-nums">
                      <span className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-priority-critical" /> Critical ({stats.priorityPcts.Critical}%)
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-priority-high" /> High ({stats.priorityPcts.High}%)
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-priority-medium" /> Medium ({stats.priorityPcts.Medium}%)
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-priority-low" /> Low ({stats.priorityPcts.Low}%)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col gap-gutter-md">
                  <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Messages over time (IST)
                  </h2>
                  <svg viewBox="0 0 300 120" className="w-full h-32">
                    <polyline
                      fill="none"
                      stroke="#0E7490"
                      strokeWidth="3"
                      points="10,95 60,82 110,45 160,25 210,55 260,70 290,85"
                    />
                    <circle cx="160" cy="25" r="4" fill="#D92D20" />
                    <text x="10" y="115" fontSize="10" fill="currentColor" className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      20:00
                    </text>
                    <text x="145" y="115" fontSize="10" fill="currentColor" className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      23:00
                    </text>
                    <text x="265" y="115" fontSize="10" fill="currentColor" className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      04:00
                    </text>
                  </svg>
                </div>

                <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col gap-gutter-md">
                  <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    Language breakdown
                  </h2>
                  <div className="flex flex-col gap-gutter-sm font-label text-label-md tabular-nums">
                    {(
                      [
                        { label: 'English (EN)', pct: stats.langPcts.EN },
                        { label: 'Hindi (HI)', pct: stats.langPcts.HI },
                        { label: 'Romanized Bengali (BN)', pct: stats.langPcts.BN },
                        { label: 'Hinglish / Mixed', pct: stats.langPcts.Mixed },
                      ] as const
                    ).map((row) => (
                      <div key={row.label} className="flex flex-col gap-1">
                        <div className="flex justify-between">
                          <span>{row.label}</span>
                          <span>{row.pct}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container">
                          <div
                            className="h-full rounded-full bg-light-secondary"
                            style={{ width: `${row.pct}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {activeTab === 'incidents' && (
            <section data-testid="admin-panel-incidents" className="flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <h1 className="font-headline text-headline-lg">All Incidents</h1>
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <select
                    data-testid="admin-filter-priority"
                    value={priorityFilter}
                    onChange={(e) =>
                      setPriorityFilter(e.target.value as 'all' | PriorityLevel)
                    }
                    aria-label="Filter incidents by priority"
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest px-gutter-sm py-gutter-xs font-label text-label-md"
                  >
                    <option value="all">All priorities</option>
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>

                  <select
                    data-testid="admin-filter-status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    aria-label="Filter incidents by status"
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest px-gutter-sm py-gutter-xs font-label text-label-md"
                  >
                    <option value="all">All statuses</option>
                    <option value="needs_verification">Needs verification</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="edited">Edited</option>
                    <option value="suspicious">Suspicious</option>
                    <option value="rejected">Rejected</option>
                    <option value="default">Default</option>
                  </select>

                  <input
                    type="search"
                    data-testid="admin-incident-search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search ID, location, or summary..."
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest px-gutter-md py-gutter-xs font-body text-body-md w-64"
                  />
                </div>
              </div>

              <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant">
                    <tr>
                      <th className="px-gutter-md py-gutter-sm font-label text-label-md">ID</th>
                      <th className="px-gutter-md py-gutter-sm font-label text-label-md">Priority</th>
                      <th className="px-gutter-md py-gutter-sm font-label text-label-md">Summary</th>
                      <th className="px-gutter-md py-gutter-sm font-label text-label-md">Location</th>
                      <th className="px-gutter-md py-gutter-sm font-label text-label-md">Status</th>
                      <th className="px-gutter-md py-gutter-sm font-label text-label-md">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                    {filteredIncidents.map((inc) => (
                      <tr key={inc.id} data-testid={`admin-incident-row-${inc.id}`}>
                        <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm">{inc.id}</td>
                        <td className="px-gutter-md py-gutter-sm">
                          <span className="px-2 py-0.5 rounded-full bg-light-surface-container font-label text-label-sm">
                            {inc.priority}
                          </span>
                        </td>
                        <td className="px-gutter-md py-gutter-sm font-body text-body-md">{inc.title}</td>
                        <td className="px-gutter-md py-gutter-sm font-body text-body-sm">
                          {inc.location ?? <span className="italic">Location unknown</span>}
                        </td>
                        <td className="px-gutter-md py-gutter-sm">
                          <span className="px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
                            {inc.status === 'rejected' && inc.rejectReason
                              ? `rejected (${inc.rejectReason})`
                              : inc.status}
                          </span>
                        </td>
                        <td className="px-gutter-md py-gutter-sm">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              data-testid="admin-view-btn"
                              data-incident-id={inc.id}
                              onClick={() => setDetailIncident(inc)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
                            >
                              <Eye className="w-3 h-3" />
                              <span>View</span>
                            </button>
                            <button
                              type="button"
                              data-testid="admin-confirm-btn"
                              data-incident-id={inc.id}
                              disabled={inc.status === 'confirmed'}
                              onClick={() => handleConfirmIncident(inc.id)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-light-secondary text-light-on-secondary font-label text-label-sm disabled:opacity-40"
                            >
                              <Check className="w-3 h-3" />
                              <span>Confirm</span>
                            </button>
                            <button
                              type="button"
                              data-testid="admin-edit-btn"
                              data-incident-id={inc.id}
                              onClick={() => openEditModal(inc)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              data-testid="admin-reject-btn"
                              data-incident-id={inc.id}
                              onClick={() => {
                                setRejectingId(inc.id);
                                setRejectReason('Prank');
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-light-error-container text-light-on-error-container font-label text-label-sm"
                            >
                              <XCircle className="w-3 h-3" />
                              <span>Reject</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeTab === 'audit' && (
            <section data-testid="admin-panel-audit" className="flex flex-col gap-gutter-md">
              <h1 className="font-headline text-headline-lg">Audit Log</h1>
              <div className="flex flex-col gap-gutter-sm">
                {auditLog.map((entry) => (
                  <div
                    key={entry.id}
                    className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md flex flex-col gap-1"
                  >
                    <div className="flex justify-between font-label text-label-md">
                      <span>
                        <strong>{entry.action}</strong> · {entry.incidentId} by {entry.operator}
                      </span>
                      <span className="font-mono text-mono-sm">{entry.timestamp}</span>
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Before: {entry.before} → After: {entry.after}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeTab === 'flagged' && (
            <section data-testid="admin-panel-flagged" className="flex flex-col gap-gutter-md">
              <h1 className="font-headline text-headline-lg">Flagged &amp; Suspicious Items</h1>
              {flaggedItems.map((inc) => (
                <div
                  key={inc.id}
                  className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-priority-critical rounded-md p-gutter-md flex flex-col gap-gutter-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-gutter-sm py-0.5 rounded-full bg-priority-critical-bg text-on-priority-critical-bg font-label text-label-sm">
                      Prompt Injection Attempt
                    </span>
                    <span className="font-mono text-mono-sm">{inc.id}</span>
                  </div>
                  <p className="font-mono text-mono-sm p-gutter-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container-low">
                    {inc.original}
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Treated as plain text. Override ignored by Auditor Guard.
                  </p>
                </div>
              ))}
            </section>
          )}

          {activeTab === 'health' && (
            <section data-testid="admin-panel-health" className="flex flex-col gap-gutter-md">
              <h1 className="font-headline text-headline-lg">Pipeline Health</h1>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
                <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md">
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Gemini Primary Rate
                  </span>
                  <p className="font-headline text-headline-lg text-priority-low tabular-nums mt-1">
                    {stats.geminiPct}%
                  </p>
                </div>
                <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md">
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Fallback Rate
                  </span>
                  <p className="font-headline text-headline-lg tabular-nums mt-1">
                    {stats.fallbackPct}%
                  </p>
                </div>
                <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md">
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Average Latency
                  </span>
                  <p className="font-headline text-headline-lg tabular-nums mt-1">
                    {telemetry.avgLatencyMs} ms
                  </p>
                </div>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Last error:{' '}
                {telemetry.lastError
                  ? `${telemetry.lastError} (${telemetry.lastErrorAt})`
                  : 'None recorded in active session.'}
              </p>
            </section>
          )}

          {activeTab === 'prompts' && (
            <section data-testid="admin-panel-prompts" className="flex flex-col gap-gutter-md">
              <h1 className="font-headline text-headline-lg">Prompt Versions (Read-Only)</h1>
              <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant">
                    <tr>
                      <th className="px-gutter-md py-gutter-sm font-label text-label-md">Stage</th>
                      <th className="px-gutter-md py-gutter-sm font-label text-label-md">Version</th>
                      <th className="px-gutter-md py-gutter-sm font-label text-label-md">Last Updated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                    {promptVersions.map((pv) => (
                      <tr key={pv.stage}>
                        <td className="px-gutter-md py-gutter-sm font-body text-body-md capitalize">
                          {pv.stage}
                        </td>
                        <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm">
                          {pv.version}
                        </td>
                        <td className="px-gutter-md py-gutter-sm font-body text-body-sm">
                          {pv.lastUpdated}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeTab === 'export' && (
            <section data-testid="admin-panel-export" className="flex flex-col gap-gutter-md">
              <h1 className="font-headline text-headline-lg">Export Data</h1>
              <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg flex flex-col items-start gap-gutter-md">
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Export masked incident records and verification statuses for shift handoff.
                </p>
                <button
                  type="button"
                  data-testid="admin-export-btn"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-secondary dark:bg-dark-secondary text-light-on-secondary dark:text-dark-on-secondary font-label text-label-lg"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Export incidents as CSV</span>
                </button>
              </div>
            </section>
          )}

          {activeTab === 'settings' && (
            <section data-testid="admin-panel-settings" className="flex flex-col gap-gutter-md">
              <h1 className="font-headline text-headline-lg">Settings</h1>
              <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-error/50 rounded-md p-gutter-lg flex flex-col items-start gap-gutter-sm">
                <h2 className="font-title text-title-md text-light-error dark:text-dark-error">
                  Danger zone
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Reset all operator confirmations, edits, and simulated audit entries back to initial prototype state.
                </p>
                <button
                  type="button"
                  data-testid="admin-reset-btn"
                  onClick={() => setResetModalOpen(true)}
                  className="px-gutter-md py-gutter-sm rounded bg-light-error text-light-on-error font-label text-label-lg"
                >
                  Reset demo data
                </button>
              </div>
            </section>
          )}
        </main>
      </div>

      <GlobalFooter subtitle="Admin Console" />

      {/* View Details Modal */}
      {detailIncident && (
        <div
          data-testid="admin-detail-modal"
          className="fixed inset-0 z-50 bg-navy-header/50 flex items-center justify-center p-gutter-md"
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-lg bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-lg flex flex-col gap-gutter-md max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
              <div>
                <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {detailIncident.id} · {detailIncident.priority} · {detailIncident.status}
                </span>
                <h2 className="font-headline text-headline-md">{detailIncident.title}</h2>
              </div>
              <button
                type="button"
                data-testid="admin-detail-close-btn"
                onClick={() => setDetailIncident(null)}
                aria-label="Close details"
                className="p-1 rounded hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col gap-gutter-sm font-body text-body-sm">
              <p>
                <strong>Location:</strong>{' '}
                {detailIncident.location ?? <span className="italic">Location unknown</span>}
              </p>
              <p>
                <strong>People:</strong> {detailIncident.people} · <strong>Injuries:</strong>{' '}
                {detailIncident.injuries}
              </p>
              <p>
                <strong>Resources needed:</strong> {detailIncident.resources}
              </p>
              <p>
                <strong>Reason:</strong> {detailIncident.reason}
              </p>
              <p>
                <strong>Confidence:</strong> {detailIncident.confidence}% ({detailIncident.confidenceLabel}) ·{' '}
                <strong>Extractor:</strong> {detailIncident.extraction.extractor}
              </p>
              {detailIncident.extraction.verification_reasons.length > 0 && (
                <p>
                  <strong>Verification reasons:</strong>{' '}
                  {detailIncident.extraction.verification_reasons.join('; ')}
                </p>
              )}
              <p>
                <strong>Advisory suggestion:</strong> {detailIncident.suggestion.teams} (
                {detailIncident.suggestion.label})
              </p>
              <div>
                <strong>Original message (masked):</strong>
                <pre className="mt-1 p-gutter-sm rounded bg-light-surface-container-low dark:bg-dark-surface-container-low font-mono text-mono-sm whitespace-pre-wrap break-words">
                  {detailIncident.original}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingIncident && (
        <div
          data-testid="admin-edit-modal"
          className="fixed inset-0 z-50 bg-navy-header/50 flex items-center justify-center p-gutter-md"
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-lg flex flex-col gap-gutter-md"
          >
            <h2 className="font-headline text-headline-md">Edit {editingIncident.id}</h2>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Verified location</span>
              <input
                data-testid="admin-edit-location-input"
                type="text"
                value={editLocation}
                onChange={(e) => setEditLocation(e.target.value)}
                placeholder="Leave blank for Location unknown"
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-sm py-gutter-xs"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">People affected</span>
              <input
                data-testid="admin-edit-people-input"
                type="text"
                value={editPeople}
                onChange={(e) => setEditPeople(e.target.value)}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-sm py-gutter-xs"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Injuries / medical</span>
              <input
                data-testid="admin-edit-injuries-input"
                type="text"
                value={editInjuries}
                onChange={(e) => setEditInjuries(e.target.value)}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-sm py-gutter-xs"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Resources needed</span>
              <input
                data-testid="admin-edit-resources-input"
                type="text"
                value={editResources}
                onChange={(e) => setEditResources(e.target.value)}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-gutter-sm py-gutter-xs"
              />
            </label>
            <div className="flex justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => setEditingIncident(null)}
                className="px-gutter-md py-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="admin-edit-save-btn"
                onClick={handleSaveEdit}
                className="px-gutter-md py-gutter-xs rounded bg-light-secondary text-light-on-secondary font-label text-label-lg"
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
          data-testid="admin-reject-modal"
          className="fixed inset-0 z-50 bg-navy-header/50 flex items-center justify-center p-gutter-md"
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-lg flex flex-col gap-gutter-md"
          >
            <h2 className="font-headline text-headline-md">Reject {rejectingId}</h2>
            <div className="flex flex-col gap-1">
              {(['Prank', 'Spam', 'Invalid', 'Duplicate'] as const).map((r) => (
                <label key={r} className="flex items-center gap-gutter-sm p-1 cursor-pointer">
                  <input
                    type="radio"
                    name="admin-reject-reason"
                    value={r}
                    checked={rejectReason === r}
                    onChange={() => setRejectReason(r)}
                  />
                  <span className="font-body text-body-md">{r}</span>
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => setRejectingId(null)}
                className="px-gutter-md py-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="admin-reject-confirm-btn"
                onClick={handleConfirmReject}
                className="px-gutter-md py-gutter-xs rounded bg-light-error text-light-on-error font-label text-label-lg"
              >
                Reject
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Confirmation Modal */}
      {resetModalOpen && (
        <div
          data-testid="admin-reset-modal"
          className="fixed inset-0 z-50 bg-navy-header/50 flex items-center justify-center p-gutter-md"
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-sm bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-lg flex flex-col gap-gutter-md"
          >
            <h2 className="font-headline text-headline-md">Reset demo data?</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              This restores the 14 sample incidents to their default unedited state.
            </p>
            <div className="flex justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                className="px-gutter-md py-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="admin-confirm-reset-btn"
                onClick={handleResetDemo}
                className="px-gutter-md py-gutter-xs rounded bg-light-error text-light-on-error font-label text-label-lg"
              >
                Confirm reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
