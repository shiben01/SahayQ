import { NextResponse } from 'next/server';
import { getIncidents, getPrompts, getTelemetry } from '@/lib/store';

export async function GET() {
  return NextResponse.json({
    incidents: getIncidents(),
    telemetry: getTelemetry(),
    promptVersions: getPrompts(),
  });
}
