import { NextResponse } from 'next/server';
import { getIncidents, resetStore } from '@/lib/store';

export async function POST() {
  resetStore();
  return NextResponse.json({
    ok: true,
    count: getIncidents().length,
  });
}
