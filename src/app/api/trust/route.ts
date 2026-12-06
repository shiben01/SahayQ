import { NextResponse } from 'next/server';
import {
  getAuditLog,
  getIncidents,
  getPrompts,
  getTelemetry,
} from '@/lib/store';

export async function GET() {
  const incidents = getIncidents();
  const telemetry = getTelemetry();
  const auditLog = getAuditLog();
  const promptVersions = getPrompts();

  return NextResponse.json({
    telemetry,
    auditLog: auditLog.slice(0, 20),
    promptVersions,
    counts: {
      total: incidents.length,
      confirmed: incidents.filter((i) => i.status === 'confirmed').length,
      needsVerification: incidents.filter((i) => i.status === 'needs_verification').length,
      suspicious: incidents.filter((i) => i.status === 'suspicious').length,
      rejected: incidents.filter((i) => i.status === 'rejected').length,
      unlocated: incidents.filter((i) => !i.location && i.status !== 'rejected').length,
    },
  });
}
