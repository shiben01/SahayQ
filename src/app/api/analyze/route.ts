import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { parseCsvMessages } from '@/lib/csv';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { analyzeMessagesInStore, type AnalyzeMessageItem } from '@/lib/store';

const MAX_MESSAGE_LENGTH = 1000;
const MAX_BATCH_SIZE = 50;

const AnalyzeRequestSchema = z.object({
  mode: z.enum(['single', 'many', 'csv']),
  message: z.string().optional(),
  messages: z.array(z.string()).optional(),
  csvText: z.string().optional(),
  sourceChannel: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`analyze:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Rate limit exceeded. Retry in ${limit.retryAfterSeconds}s.` },
      {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body' }, { status: 400 });
  }

  const parsed = AnalyzeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid analyze payload', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { mode, message, messages, csvText, sourceChannel } = parsed.data;
  let items: AnalyzeMessageItem[] = [];

  try {
    if (mode === 'single') {
      const trimmed = (message ?? '').trim();
      if (!trimmed) {
        return NextResponse.json({ error: 'Message cannot be empty' }, { status: 400 });
      }
      items = [{ message: trimmed, sourceChannel: sourceChannel || 'web' }];
    } else if (mode === 'many') {
      const list = (messages ?? []).map((m) => m.trim()).filter(Boolean);
      if (list.length === 0) {
        return NextResponse.json(
          { error: 'Provide at least one non-empty message line' },
          { status: 400 }
        );
      }
      items = list.map((m) => ({ message: m, sourceChannel: sourceChannel || 'web' }));
    } else if (mode === 'csv') {
      if (!csvText || !csvText.trim()) {
        return NextResponse.json({ error: 'CSV content is empty' }, { status: 400 });
      }
      items = parseCsvMessages(csvText);
      if (items.length === 0) {
        return NextResponse.json(
          { error: 'No non-empty rows found in CSV "message" column' },
          { status: 400 }
        );
      }
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to parse input' },
      { status: 400 }
    );
  }

  if (items.length > MAX_BATCH_SIZE) {
    return NextResponse.json(
      { error: `Batch size exceeds limit of ${MAX_BATCH_SIZE} messages` },
      { status: 400 }
    );
  }

  for (const item of items) {
    if (item.message.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json(
        { error: `Message exceeds max length of ${MAX_MESSAGE_LENGTH} characters` },
        { status: 400 }
      );
    }
  }

  const outcome = await analyzeMessagesInStore(items);
  const createdCount = outcome.results.filter((r) => r.action === 'created').length;
  const mergedCount = outcome.results.filter((r) => r.action === 'merged').length;
  const usedFallback = outcome.results.some((r) => r.usedFallback);

  return NextResponse.json({
    processedCount: outcome.results.length,
    createdCount,
    mergedCount,
    usedFallback,
    incidents: outcome.incidents,
    telemetry: outcome.telemetry,
    results: outcome.results.map((r) => ({
      action: r.action,
      incidentId: r.incident.id,
      mergedIntoId: r.mergedIntoId,
      usedFallback: r.usedFallback,
      priority: r.incident.priority,
    })),
  });
}
