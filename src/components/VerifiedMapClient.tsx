'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import type { IncidentCard, PriorityLevel } from '@/lib/types';
import { useAppShell } from './AppShellContext';
import { GlobalFooter } from './GlobalFooter';
import { PrototypeBanner } from './PrototypeBanner';
import { PublicHeader } from './PublicHeader';

interface VerifiedMapClientProps {
  initialIncidents: IncidentCard[];
}

const KNOWN_PIN_COORDS: Record<string, { top: number; left: number }> = {
  'rampur school road ward 4': { top: 34, left: 26 },
  'kestopur bridge east approach': { top: 42, left: 62 },
  'dumdum govt primary school': { top: 66, left: 40 },
  'salt lake sector 1': { top: 72, left: 76 },
  'subhash nagar lane 3 ward 12': { top: 24, left: 48 },
  'baguiati jora mandir ward 7': { top: 52, left: 74 },
  'station road sector 2': { top: 58, left: 22 },
  'nalta colony lane 5': { top: 20, left: 68 },
  'ballygunge phc': { top: 78, left: 54 },
  'civic center road': { top: 48, left: 44 },
};

function getPinCoords(inc: IncidentCard, index: number): { top: number; left: number } {
  const norm = (inc.normalizedLocation || inc.location || '').toLowerCase();
  for (const [key, coords] of Object.entries(KNOWN_PIN_COORDS)) {
    if (norm.includes(key) || key.includes(norm)) {
      return coords;
    }
  }
  // Deterministic fallback position within sector grid
  let hash = 0;
  for (let i = 0; i < norm.length; i++) {
    hash = (hash * 31 + norm.charCodeAt(i)) % 1000;
  }
  return {
    top: 18 + ((hash + index * 17) % 66),
    left: 16 + ((hash * 7 + index * 23) % 70),
  };
}

function pinVisual(priority: PriorityLevel) {
  if (priority === 'Critical') {
    return {
      pinCls: 'bg-priority-critical text-on-priority-critical',
      badgeCls: 'bg-priority-critical-bg text-on-priority-critical-bg',
      Icon: AlertOctagon,
    };
  }
  if (priority === 'High') {
    return {
      pinCls: 'bg-priority-high text-on-priority-high',
      badgeCls: 'bg-priority-high-bg text-on-priority-high-bg',
      Icon: AlertTriangle,
    };
  }
  if (priority === 'Medium') {
    return {
      pinCls: 'bg-priority-medium text-on-priority-medium',
      badgeCls: 'bg-priority-medium-bg text-on-priority-medium-bg',
      Icon: Clock,
    };
  }
  return {
    pinCls: 'bg-priority-low text-on-priority-low',
    badgeCls: 'bg-priority-low-bg text-on-priority-low-bg',
    Icon: CheckCircle2,
  };
}

export function VerifiedMapClient({ initialIncidents }: VerifiedMapClientProps) {
  const { t } = useAppShell();

  // MH-12: Map shows ONLY Confirmed incidents that have a location
  const verifiedLocated = useMemo(
    () =>
      initialIncidents.filter(
        (inc) => inc.status === 'confirmed' && Boolean(inc.location && inc.location.trim())
      ),
    [initialIncidents]
  );

  const unlocatedHeldCount = useMemo(
    () =>
      initialIncidents.filter(
        (inc) => inc.status !== 'rejected' && !inc.location
      ).length,
    [initialIncidents]
  );

  const [selectedId, setSelectedId] = useState<string | null>(
    verifiedLocated[0]?.id ?? null
  );

  return (
    <div className="min-h-screen flex flex-col">
      <PrototypeBanner />
      <PublicHeader activePath="/verified-map" />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-gutter-md lg:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-md">
        {/* Note Banner */}
        <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm shadow-sm">
          <div className="flex items-center gap-gutter-sm">
            <ShieldCheck className="w-5 h-5 text-priority-low shrink-0" aria-hidden="true" />
            <h1 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              {t.verifiedMapNote}
            </h1>
          </div>
          <span
            data-testid="verified-map-summary"
            className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums"
          >
            {verifiedLocated.length} verified pins · {unlocatedHeldCount} unlocated held in queue
          </span>
        </div>

        {/* Map + Side List */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
          {/* Map Canvas Area (8 cols) */}
          <section
            aria-label="District operational map"
            data-testid="verified-map-canvas"
            className="lg:col-span-8 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col gap-gutter-sm min-h-[480px]"
          >
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Sector Grid · North-East Flood Zone
              </span>
              <div className="flex items-center gap-gutter-md">
                <span className="inline-flex items-center gap-1 font-label text-label-sm">
                  <span className="w-2.5 h-2.5 rounded-full bg-priority-critical" /> Critical
                </span>
                <span className="inline-flex items-center gap-1 font-label text-label-sm">
                  <span className="w-2.5 h-2.5 rounded-full bg-priority-high" /> High
                </span>
                <span className="inline-flex items-center gap-1 font-label text-label-sm">
                  <span className="w-2.5 h-2.5 rounded-full bg-priority-medium" /> Medium
                </span>
                <span className="inline-flex items-center gap-1 font-label text-label-sm">
                  <span className="w-2.5 h-2.5 rounded-full bg-priority-low" /> Low
                </span>
              </div>
            </div>

            <div className="relative flex-1 min-h-[400px] rounded bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
              <svg
                viewBox="0 0 800 450"
                className="w-full h-full object-cover opacity-50"
                aria-hidden="true"
              >
                <defs>
                  <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                    <path
                      d="M 40 0 L 0 0 0 40"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="0.6"
                      className="text-light-outline-variant dark:text-dark-outline-variant"
                    />
                  </pattern>
                </defs>
                <rect width="800" height="450" fill="url(#grid)" />
                <path
                  d="M 0 180 Q 220 220 420 150 T 800 190"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="18"
                  className="text-light-secondary-container dark:text-dark-secondary-container"
                />
                <path
                  d="M 120 0 L 180 450"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  className="text-light-outline dark:text-dark-outline"
                />
                <path
                  d="M 0 310 L 800 280"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  className="text-light-outline dark:text-dark-outline"
                />
                <path
                  d="M 480 0 L 520 450"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  className="text-light-outline dark:text-dark-outline"
                />
              </svg>

              {verifiedLocated.map((inc, idx) => {
                const coords = getPinCoords(inc, idx);
                const vis = pinVisual(inc.priority);
                const PinIcon = vis.Icon;
                const shortLoc = (inc.location || '').split(',')[0].split(' ').slice(0, 2).join(' ');
                return (
                  <button
                    key={inc.id}
                    type="button"
                    data-testid={`map-pin-${inc.id}`}
                    onClick={() => setSelectedId(inc.id)}
                    style={{ top: `${coords.top}%`, left: `${coords.left}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary rounded p-1"
                  >
                    <span className="px-gutter-sm py-0.5 rounded bg-navy-header text-on-navy-header font-mono text-mono-sm shadow-sm whitespace-nowrap">
                      {inc.id} · {shortLoc}
                    </span>
                    <span
                      className={`w-7 h-7 rounded-full ${vis.pinCls} border-2 border-light-surface-container-lowest shadow-md flex items-center justify-center group-hover:scale-110 transition-transform ${
                        selectedId === inc.id ? 'ring-2 ring-light-secondary scale-110' : ''
                      }`}
                    >
                      <PinIcon className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Side List of Verified Incidents (4 cols) */}
          <aside
            aria-labelledby="verified-list-heading"
            data-testid="verified-map-list"
            className="lg:col-span-4 flex flex-col gap-gutter-sm"
          >
            <h2
              id="verified-list-heading"
              className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface"
            >
              {t.verifiedIncidentsList}
            </h2>

            <div className="flex flex-col gap-gutter-sm">
              {verifiedLocated.length === 0 ? (
                <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg text-center">
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    No confirmed incidents with a verified location yet.
                  </p>
                </div>
              ) : (
                verifiedLocated.map((inc) => {
                  const vis = pinVisual(inc.priority);
                  const active = selectedId === inc.id;
                  return (
                    <article
                      key={inc.id}
                      data-testid={`map-card-${inc.id}`}
                      onClick={() => setSelectedId(inc.id)}
                      className={
                        active
                          ? 'cursor-pointer bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border-2 border-light-secondary dark:border-dark-secondary rounded-md p-gutter-md shadow-sm flex flex-col gap-gutter-xs'
                          : 'cursor-pointer bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col gap-gutter-xs'
                      }
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`px-gutter-sm py-0.5 rounded-full ${vis.badgeCls} font-label text-label-sm`}
                        >
                          {inc.priority}
                        </span>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {inc.id}
                        </span>
                      </div>
                      <h3 className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                        {inc.location}
                      </h3>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {inc.people} · {inc.resources}
                        {inc.mergedCount > 1 ? ` · Merged ×${inc.mergedCount}` : ''}
                      </p>
                    </article>
                  );
                })
              )}
            </div>
          </aside>
        </div>
      </main>

      <GlobalFooter subtitle="Control Room UI" />
    </div>
  );
}
