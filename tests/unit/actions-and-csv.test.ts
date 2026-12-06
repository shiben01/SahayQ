import { beforeEach, describe, expect, it } from 'vitest';
import { parseCsvMessages } from '@/lib/csv';
import {
  confirmIncidentInStore,
  editIncidentInStore,
  getAuditLog,
  getIncidents,
  rejectIncidentInStore,
  resetStore,
} from '@/lib/store';

describe('Operator actions (MH-04) & CSV upload parsing (MH-05)', () => {
  beforeEach(() => {
    resetStore();
  });

  it('Confirm, Edit, and Reject update incident status and write before/after entries to audit log', () => {
    // Confirm INC-102
    const confirmed = confirmIncidentInStore('INC-102', 'Op. Tester');
    expect(confirmed?.status).toBe('confirmed');
    expect(confirmed?.badges).not.toContain('Needs human verification');

    // Edit INC-103 (adds location and confirms)
    const edited = editIncidentInStore(
      'INC-103',
      {
        location: 'Park Circus Lane 4',
        people: '4 people',
        injuries: 'None reported',
        resources: 'Rescue boat',
      },
      'Op. Tester'
    );
    expect(edited?.status).toBe('confirmed');
    expect(edited?.location).toBe('Park Circus Lane 4');

    // Reject INC-112
    const rejected = rejectIncidentInStore('INC-112', 'Spam', 'Op. Tester');
    expect(rejected?.status).toBe('rejected');
    expect(rejected?.rejectReason).toBe('Spam');

    const log = getAuditLog();
    expect(log[0].action).toBe('Reject');
    expect(log[0].after).toContain('Spam');
    expect(log[1].action).toBe('Edit');
    expect(log[1].before).toContain('Location unknown');
    expect(log[1].after).toContain('Park Circus Lane 4');
    expect(log[2].action).toBe('Confirm');
    expect(log[2].incidentId).toBe('INC-102');

    // Verify sorting preserves Critical -> High -> Medium -> Low
    const all = getIncidents();
    expect(all[0].priority).toBe('Critical');
  });

  it('parses CSV with quoted "message" column and rejects CSV without message column', () => {
    const csv = `timestamp,message,source_channel\n22:10,"Rampur Road, 4 trapped",whatsapp\n22:12,"Simple alert",sms`;
    const rows = parseCsvMessages(csv);
    expect(rows).toHaveLength(2);
    expect(rows[0].message).toBe('Rampur Road, 4 trapped');
    expect(rows[1].sourceChannel).toBe('sms');

    expect(() => parseCsvMessages('timestamp,text\n22:10,hello')).toThrow(
      /message/i
    );
  });
});
