import { VerifiedMapClient } from '@/components/VerifiedMapClient';
import { getIncidents } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default function VerifiedMapPage() {
  const incidents = getIncidents();
  return <VerifiedMapClient initialIncidents={incidents} />;
}
