// src/app/api/meal-logs/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { updateMealLog, deleteMealLog } from '@/db/queries/meal-logs';
import { computeAndSaveDaySummary } from '@/db/queries/day-summary';
import { getSupabase } from '@/lib/supabase/server';
import { getCurrentUser } from '@/lib/supabase/auth';

// PATCH /api/meal-logs/:id
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  try {
    const log = await updateMealLog(user.id, params.id, body as Parameters<typeof updateMealLog>[2]);
    computeAndSaveDaySummary(user.id, log.meal_date).catch(console.error);
    return NextResponse.json(log);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// DELETE /api/meal-logs/:id
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    // Get date before deleting for summary recompute
    const db = getSupabase();
    const { data } = await db
      .from('meal_logs')
      .select('meal_date')
      .eq('id', params.id)
      .eq('user_id', user.id)
      .single();

    await deleteMealLog(user.id, params.id);

    if (data?.meal_date) {
      computeAndSaveDaySummary(user.id, data.meal_date).catch(console.error);
    }

    return new NextResponse(null, { status: 204 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
