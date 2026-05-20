// src/app/api/day-summary/[date]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getDaySummary, computeAndSaveDaySummary } from '@/db/queries/day-summary';
import { getCurrentUser } from '@/lib/supabase/auth';

// GET /api/day-summary/YYYY-MM-DD
export async function GET(
  _req: NextRequest,
  { params }: { params: { date: string } }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { date } = params;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: 'Invalid date format' }, { status: 400 });
  }

  try {
    // Try cached summary first; compute on miss
    let summary = await getDaySummary(user.id, date);
    if (!summary) summary = await computeAndSaveDaySummary(user.id, date);
    return NextResponse.json(summary);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

// POST /api/day-summary/YYYY-MM-DD — force recompute
export async function POST(
  _req: NextRequest,
  { params }: { params: { date: string } }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { date } = params;
  try {
    const summary = await computeAndSaveDaySummary(user.id, date);
    return NextResponse.json(summary);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
