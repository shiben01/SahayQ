import { NextResponse } from 'next/server';
import { getIncidents } from '@/lib/store';

function csvCell(value: string | number | null | undefined): string {
  const s = value === null || value === undefined ? '' : String(value);
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET() {
  const incidents = getIncidents();
  const headers = [
    'id',
    'priority',
    'status',
    'title',
    'location',
    'people',
    'injuries',
    'resources',
    'confidence',
    'lang',
    'extractor',
    'masked_original',
  ];

  const rows = incidents.map((inc) =>
    [
      csvCell(inc.id),
      csvCell(inc.priority),
      csvCell(inc.status),
      csvCell(inc.title),
      csvCell(inc.location ?? 'Location unknown'),
      csvCell(inc.people),
      csvCell(inc.injuries),
      csvCell(inc.resources),
      csvCell(`${inc.confidence}%`),
      csvCell(inc.lang),
      csvCell(inc.extraction.extractor),
      csvCell(inc.original),
    ].join(',')
  );

  const csv = [headers.join(','), ...rows].join('\n');
  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="sahayq-incidents-masked.csv"',
    },
  });
}
