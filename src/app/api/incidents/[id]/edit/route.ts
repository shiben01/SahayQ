import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { editIncidentInStore, getIncidents, getTelemetry } from '@/lib/store';

const EditSchema = z.object({
  location: z.string().nullable().optional(),
  people: z.string().max(120),
  injuries: z.string().max(160),
  resources: z.string().max(200),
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

  const parsed = EditSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid edit payload' }, { status: 400 });
  }

  const updated = editIncidentInStore(id, {
    location: parsed.data.location ?? null,
    people: parsed.data.people,
    injuries: parsed.data.injuries,
    resources: parsed.data.resources,
  });

  if (!updated) {
    return NextResponse.json({ error: 'Incident not found' }, { status: 404 });
  }

  return NextResponse.json({
    incident: updated,
    incidents: getIncidents(),
    telemetry: getTelemetry(),
  });
}
