import { NextResponse } from 'next/server';
import {
  getAuditLog,
  getIncidents,
  getPrompts,
  getTelemetry,
} from '@/lib/store';

export async function GET() {
  const incidents = getIncidents();
  const auditLog = getAuditLog();
  const telemetry = getTelemetry();
  const promptVersions = getPrompts();

  const total = incidents.length || 1;
  const criticalCount = incidents.filter((i) => i.priority === 'Critical').length;
  const highCount = incidents.filter((i) => i.priority === 'High').length;
  const mediumCount = incidents.filter((i) => i.priority === 'Medium').length;
  const lowCount = incidents.filter((i) => i.priority === 'Low').length;
  const verifyCount = incidents.filter((i) => i.status === 'needs_verification').length;
  const suspiciousCount = incidents.filter((i) => i.status === 'suspicious').length;
  const rejectedCount = incidents.filter((i) => i.status === 'rejected').length;
  const avgConfidence =
    incidents.reduce((sum, i) => sum + i.confidence, 0) / total;

  const langCounts = {
    EN: incidents.filter((i) => i.lang === 'EN').length,
    HI: incidents.filter((i) => i.lang === 'HI').length,
    BN: incidents.filter((i) => i.lang === 'BN').length,
    Mixed: incidents.filter((i) => i.lang === 'Mixed').length,
  };

  return NextResponse.json({
    incidents,
    auditLog,
    flaggedItems: incidents.filter(
      (i) => i.status === 'suspicious' || i.extraction.suspicious.flagged
    ),
    telemetry,
    promptVersions,
    stats: {
      totalIncidents: incidents.length,
      criticalCount,
      highCount,
      mediumCount,
      lowCount,
      verifyPct: Math.round((verifyCount / total) * 1000) / 10,
      suspiciousCount,
      rejectedCount,
      avgConfidencePct: Math.round(avgConfidence * 10) / 10,
      langPcts: {
        EN: Math.round((langCounts.EN / total) * 100),
        HI: Math.round((langCounts.HI / total) * 100),
        BN: Math.round((langCounts.BN / total) * 100),
        Mixed: Math.round((langCounts.Mixed / total) * 100),
      },
    },
  });
}
