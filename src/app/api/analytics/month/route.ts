import { NextRequest, NextResponse } from "next/server";
import { parseISO, startOfMonth, endOfMonth } from "date-fns";
import { buildMonthAnalytics } from "@/lib/analytics";
import { getDaySummariesRange } from "@/db/queries/day-summary";
import { getSupabase } from "@/lib/supabase/server";
import { getNutritionTargets } from "@/lib/profile-targets";
import { getCurrentUser } from "@/lib/supabase/auth";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const dateParam = req.nextUrl.searchParams.get("date") ?? new Date().toISOString().slice(0, 10);
  const reference = parseISO(dateParam);
  const from = startOfMonth(reference).toISOString().slice(0, 10);
  const to = endOfMonth(reference).toISOString().slice(0, 10);
  const db = getSupabase();
  const [{ data: weights, error: weightError }, summaries, targets] = await Promise.all([
    db.from("weight_logs").select("logged_at,weight_kg").eq("user_id", user.id).gte("logged_at", from).lte("logged_at", to).order("logged_at"),
    getDaySummariesRange(user.id, from, to),
    getNutritionTargets(),
  ]);
  if (weightError) {
    return NextResponse.json({ error: weightError.message }, { status: 500 });
  }
  return NextResponse.json(
    buildMonthAnalytics(
      reference,
      summaries,
      weights ?? [],
      targets
        ? {
            targetCalories: targets.targetCalories,
            targetProteinG: targets.macros.proteinG,
          }
        : null
    )
  );
}
