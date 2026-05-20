import { NextRequest, NextResponse } from "next/server";
import { parseISO, startOfWeek, endOfWeek } from "date-fns";
import { buildWeekAnalytics } from "@/lib/analytics";
import { getDaySummariesRange } from "@/db/queries/day-summary";
import { getNutritionTargets } from "@/lib/profile-targets";
import { getCurrentUser } from "@/lib/supabase/auth";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const dateParam = req.nextUrl.searchParams.get("date") ?? new Date().toISOString().slice(0, 10);
  const reference = parseISO(dateParam);
  const from = startOfWeek(reference, { weekStartsOn: 1 }).toISOString().slice(0, 10);
  const to = endOfWeek(reference, { weekStartsOn: 1 }).toISOString().slice(0, 10);
  const [summaries, targets] = await Promise.all([
    getDaySummariesRange(user.id, from, to),
    getNutritionTargets(),
  ]);
  return NextResponse.json(
    buildWeekAnalytics(
      reference,
      summaries,
      targets
        ? {
            targetCalories: targets.targetCalories,
            targetProteinG: targets.macros.proteinG,
          }
        : null
    )
  );
}
