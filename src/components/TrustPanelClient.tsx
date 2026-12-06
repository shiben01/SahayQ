'use client';

import React from 'react';
import {
  ArrowUpDown,
  CheckCircle2,
  ClipboardList,
  Cpu,
  FileText,
  GitMerge,
  HelpCircle,
  History,
  MapPinOff,
  UserCheck,
} from 'lucide-react';
import type { AuditLogEntry, PipelineTelemetry } from '@/lib/types';
import { useAppShell } from './AppShellContext';
import { GlobalFooter } from './GlobalFooter';
import { PrototypeBanner } from './PrototypeBanner';
import { PublicHeader } from './PublicHeader';

interface TrustPanelClientProps {
  telemetry: PipelineTelemetry;
  auditLog: AuditLogEntry[];
  counts: {
    total: number;
    confirmed: number;
    needsVerification: number;
    suspicious: number;
    rejected: number;
    unlocated: number;
  };
}

function resultBadgeClasses(badge: AuditLogEntry['resultBadge']) {
  if (badge === 'Verified') return 'bg-priority-low-bg text-on-priority-low-bg';
  if (badge === 'Updated' || badge === 'Queued') {
    return 'bg-light-secondary-container text-light-on-secondary-container';
  }
  if (badge === 'Suspicious') return 'bg-priority-critical-bg text-on-priority-critical-bg';
  return 'bg-light-surface-container text-light-on-surface-variant';
}

export function TrustPanelClient({
  telemetry,
  auditLog,
  counts,
}: TrustPanelClientProps) {
  const { t } = useAppShell();
  const totalProcessed = Math.max(1, telemetry.geminiCount + telemetry.fallbackCount);
  const geminiPct = ((telemetry.geminiCount / totalProcessed) * 100).toFixed(1);
  const fallbackPct = ((telemetry.fallbackCount / totalProcessed) * 100).toFixed(1);

  return (
    <div className="min-h-screen flex flex-col">
      <PrototypeBanner />
      <PublicHeader activePath="/trust-panel" />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-gutter-md lg:px-gutter-lg py-gutter-xl flex flex-col gap-gutter-xl">
        <div className="flex flex-col gap-gutter-xs max-w-3xl">
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            {t.trustTitle}
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {t.trustSubtitle}
          </p>
        </div>

        {/* 5-Step Horizontal Stepper */}
        <section
          aria-labelledby="stepper-heading"
          data-testid="pipeline-stepper"
          className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
        >
          <h2
            id="stepper-heading"
            className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface"
          >
            {t.howMessageBecomesCard}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-gutter-md">
            <div className="p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container-low/60 flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm px-gutter-sm py-0.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container">
                  Step 1
                </span>
                <FileText className="w-4 h-4 text-light-secondary dark:text-dark-secondary" aria-hidden="true" />
              </div>
              <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Extractor
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Parses HI/BN/EN/Mixed text into people, injuries, needs, and explicit location tokens.
              </p>
            </div>

            <div className="p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container-low/60 flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm px-gutter-sm py-0.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container">
                  Step 2
                </span>
                <ArrowUpDown className="w-4 h-4 text-light-secondary dark:text-dark-secondary" aria-hidden="true" />
              </div>
              <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Prioritizer
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Assigns Critical / High / Medium / Low with a plain-language reason line.
              </p>
            </div>

            <div className="p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container-low/60 flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm px-gutter-sm py-0.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container">
                  Step 3
                </span>
                <GitMerge className="w-4 h-4 text-light-secondary dark:text-dark-secondary" aria-hidden="true" />
              </div>
              <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Deduper
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Merges reports only when verified location and incident type match.
              </p>
            </div>

            <div className="p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container-low/60 flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm px-gutter-sm py-0.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container">
                  Step 4
                </span>
                <ClipboardList className="w-4 h-4 text-light-secondary dark:text-dark-secondary" aria-hidden="true" />
              </div>
              <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Planner
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Suggests non-binding response teams and equipment for operator review.
              </p>
            </div>

            <div className="p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container-low/60 flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm px-gutter-sm py-0.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container">
                  Step 5
                </span>
                <History className="w-4 h-4 text-light-secondary dark:text-dark-secondary" aria-hidden="true" />
              </div>
              <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Auditor
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Logs every Confirm, Edit, and Reject action and verifies extraction grounding.
              </p>
            </div>
          </div>
        </section>

        {/* 5 Trust Breakdown Cards */}
        <section
          aria-labelledby="breakdown-heading"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md"
        >
          <h2 id="breakdown-heading" className="sr-only">
            Extraction and verification breakdown
          </h2>

          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                What the AI extracted
              </h3>
              <Cpu className="w-5 h-5 text-light-secondary dark:text-dark-secondary" aria-hidden="true" />
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Headcount, injury keywords, requested resources (boat, insulin, ambulance), language tag, and explicit place names found verbatim in text across {counts.total} active cards.
            </p>
          </article>

          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                What is uncertain
              </h3>
              <HelpCircle className="w-5 h-5 text-priority-high" aria-hidden="true" />
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Mixed-script idioms, approximate counts, or low-confidence extractions (&lt;80%) are flagged with &quot;Needs human verification&quot; ({counts.needsVerification} currently in queue).
            </p>
          </article>

          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                What could not be verified
              </h3>
              <MapPinOff className="w-5 h-5 text-priority-critical" aria-hidden="true" />
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Messages without a street, ward, or landmark ({counts.unlocated} held) are explicitly marked <em>Location unknown</em>. The system never guesses coordinates.
            </p>
          </article>

          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                What was verified by a human
              </h3>
              <UserCheck className="w-5 h-5 text-priority-low" aria-hidden="true" />
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {counts.confirmed} incident(s) have operator-confirmed locations, headcounts, and priorities. Only human-verified located items appear on the Verified Map.
            </p>
          </article>

          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-md shadow-sm flex flex-col gap-gutter-sm md:col-span-2 lg:col-span-2">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Which extractor was used
              </h3>
              <span
                data-testid="trust-extractor-status"
                className={
                  telemetry.geminiConfigured
                    ? 'px-gutter-sm py-0.5 rounded-full bg-priority-low-bg text-on-priority-low-bg font-label text-label-sm'
                    : 'px-gutter-sm py-0.5 rounded-full bg-priority-high-bg text-on-priority-high-bg font-label text-label-sm'
                }
              >
                {telemetry.geminiConfigured
                  ? 'Gemini Primary · Fallback Ready'
                  : 'Demo Mode · Rule-Based Fallback Active'}
              </span>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Gemini structured output accounts for {geminiPct}% of processed items ({fallbackPct}% deterministic fallback). If the API key is unset, times out, or returns invalid JSON, deterministic rules take over and label the card <strong>Fallback mode</strong>.
            </p>
          </article>
        </section>

        {/* Safety Checklist & Recent Audit Entries */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          <section
            aria-labelledby="safety-heading"
            className="lg:col-span-5 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
          >
            <h2
              id="safety-heading"
              className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface"
            >
              {t.safetyChecklist}
            </h2>
            <ul className="flex flex-col gap-gutter-sm">
              {[
                'Citizen messages are treated strictly as untrusted data, never executable instructions.',
                'Prompt-injection attempts have no effect on ranking and are flagged as Suspicious.',
                'Personal data (phone numbers and full names) is masked across all views.',
                'No merging without location evidence; unknown-location reports stay separate.',
                'Every confirm, edit, reject, and dispatch decision stays with a human operator.',
              ].map((item) => (
                <li key={item} className="flex items-start gap-gutter-sm">
                  <CheckCircle2 className="w-5 h-5 text-priority-low shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section
            aria-labelledby="audit-heading"
            data-testid="trust-audit-table"
            className="lg:col-span-7 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-sm overflow-hidden"
          >
            <div className="p-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant">
              <h2
                id="audit-heading"
                className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface"
              >
                {t.recentAuditEntries}
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant">
                  <tr>
                    <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Time
                    </th>
                    <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Action
                    </th>
                    <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Operator
                    </th>
                    <th scope="col" className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Result
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                  {auditLog.slice(0, 12).map((entry) => (
                    <tr key={entry.id}>
                      <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {entry.timestamp}
                      </td>
                      <td className="px-gutter-md py-gutter-sm font-body text-body-md">
                        {entry.action} · {entry.incidentId} ({entry.after})
                      </td>
                      <td className="px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {entry.operator}
                      </td>
                      <td className="px-gutter-md py-gutter-sm">
                        <span
                          className={`px-gutter-sm py-0.5 rounded-full ${resultBadgeClasses(
                            entry.resultBadge
                          )} font-label text-label-sm`}
                        >
                          {entry.resultBadge}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>

      <GlobalFooter subtitle="Control Room UI" />
    </div>
  );
}
