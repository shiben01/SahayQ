import { OperatorQueueClient } from '@/components/OperatorQueueClient';
import { getIncidents, getTelemetry } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const incidents = getIncidents();
  const telemetry = getTelemetry();

  return (
    <OperatorQueueClient
      initialIncidents={incidents}
      initialTelemetry={telemetry}
    />
  );
}
