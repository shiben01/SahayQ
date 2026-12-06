import { AdminDashboardClient } from '@/components/AdminDashboardClient';
import {
  getAuditLog,
  getIncidents,
  getPrompts,
  getTelemetry,
} from '@/lib/store';

export const dynamic = 'force-dynamic';

export default function AdminDashboardPage() {
  return (
    <AdminDashboardClient
      initialIncidents={getIncidents()}
      initialAuditLog={getAuditLog()}
      initialTelemetry={getTelemetry()}
      promptVersions={getPrompts()}
    />
  );
}
