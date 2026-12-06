import { TrustPanelClient } from '@/components/TrustPanelClient';
import { getAuditLog, getIncidents, getTelemetry } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default function TrustPanelPage() {
  const incidents = getIncidents();
  const telemetry = getTelemetry();
  const auditLog = getAuditLog();

  return (
    <TrustPanelClient
      telemetry={telemetry}
      auditLog={auditLog}
      counts={{
        total: incidents.length,
        confirmed: incidents.filter((i) => i.status === 'confirmed').length,
        needsVerification: incidents.filter((i) => i.status === 'needs_verification').length,
        suspicious: incidents.filter((i) => i.status === 'suspicious').length,
        rejected: incidents.filter((i) => i.status === 'rejected').length,
        unlocated: incidents.filter((i) => !i.location && i.status !== 'rejected').length,
      }}
    />
  );
}
