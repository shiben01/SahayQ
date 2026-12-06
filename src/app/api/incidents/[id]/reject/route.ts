import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getIncidents, getTelemetry, rejectIncidentInStore } from '@/lib/store';

const RejectSchema = z.object({
  reason: z.enum(['Prank', 'Spam', 'Invalid', 'Duplicate']),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = RejectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Reason must be one of Prank, Spam, Invalid, Duplicate' },
      { status: 400 }
    );
  }

  const updated = rejectIncidentInStore(id, parsed.data.reason);
  if (!updated) {
    return NextResponse.json({ error: 'Incident not found' }, { status: 404 });
  }

  return NextResponse.json({
    incident: updated,
    incidents: getIncidents(),
    telemetry: getTelemetry(),
  });
}
