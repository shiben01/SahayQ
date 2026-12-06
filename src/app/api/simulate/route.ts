import { NextResponse } from 'next/server';
import { runFiveStagePipeline } from '@/lib/pipeline';
import { loadScenarioMessages } from '@/lib/store';
import type { IncidentCard } from '@/lib/types';

export interface SimulateEventView {
  step: number;
  time: string;
  id: string;
  priority: IncidentCard['priority'];
  title: string;
  note: string;
  lang: IncidentCard['lang'];
  location: string | null;
  action: 'created' | 'merged';
  suspicious: boolean;
  isPrank: boolean;
}

export async function GET() {
  const scenario = loadScenarioMessages();
  const simIncidents: IncidentCard[] = [];
  const events: SimulateEventView[] = [];
  let nextInc = 201;

  for (let idx = 0; idx < scenario.length; idx++) {
    const row = scenario[idx];
    const outcome = await runFiveStagePipeline({
      rawMessage: row.message,
      messageId: row.id,
      sourceChannel: row.source,
      timestamp: row.time,
      existingIncidents: simIncidents,
      nextIncidentNumber: nextInc,
      extractorOptions: { apiKey: '' }, // deterministic replay using /data scenario
    });

    if (outcome.action === 'merged') {
      const targetIdx = simIncidents.findIndex(
        (i) => i.id === outcome.incident.id
      );
      if (targetIdx >= 0) simIncidents[targetIdx] = outcome.incident;
    } else {
      nextInc++;
      simIncidents.push(outcome.incident);
    }

    const isPrank =
      /\b(pizza|haha|free\s+flood\s+relief\s+recharge|spam\.example)\b/i.test(
        row.message
      );

    let note = `Verified location · ${row.lang}`;
    if (outcome.incident.extraction.suspicious.flagged) {
      note = 'Injection attempt flagged';
    } else if (outcome.action === 'merged') {
      note = `Duplicate merged (${outcome.incident.mergedCount} reports)`;
    } else if (isPrank) {
      note = 'Prank / spam isolated';
    } else if (!outcome.incident.location) {
      note = 'No location, kept separate';
    } else if (outcome.incident.extraction.needs_human_verification) {
      note = `Needs human verification · ${row.lang}`;
    }

    events.push({
      step: idx + 1,
      time: row.time,
      id: outcome.incident.id,
      priority: outcome.incident.priority,
      title: outcome.incident.title,
      note,
      lang: row.lang,
      location: outcome.incident.location,
      action: outcome.action,
      suspicious: outcome.incident.extraction.suspicious.flagged,
      isPrank,
    });
  }

  return NextResponse.json({
    totalEvents: events.length,
    events,
    summary: {
      mergedCount: events.filter((e) => e.action === 'merged').length,
      injectionCount: events.filter((e) => e.suspicious).length,
      noLocationCount: events.filter((e) => !e.location && !e.suspicious && !e.isPrank).length,
      prankCount: events.filter((e) => e.isPrank).length,
    },
  });
}
