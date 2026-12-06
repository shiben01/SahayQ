import { NextResponse, type NextRequest } from 'next/server';
import { confirmIncidentInStore, getIncidents, getTelemetry } from '@/lib/store';

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const updated = confirmIncidentInStore(id);
  if (!updated) {
    return NextResponse.json({ error: 'Incident not found' }, { status: 404 });
  }
  return NextResponse.json({
    incident: updated,
    incidents: getIncidents(),
    telemetry: getTelemetry(),
  });
}
