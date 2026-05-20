import { getSupabase } from "@/lib/supabase/server";
import { computeTargets } from "@/lib/nutrition";
import { getCurrentUser } from "@/lib/supabase/auth";
import { DEFAULT_SETTINGS } from "@/db/queries/settings";
import { rowToProfile, rowToSettings, type UserProfileRow, type UserSettingsRow } from "@/db/types";

export async function getTargetCalories(): Promise<number> {
  const targets = await getNutritionTargets();
  return targets?.targetCalories ?? 2000;
}

export async function getNutritionTargets() {
  const user = await getCurrentUser();
  if (!user) return null;
  const db = getSupabase();
  const [{ data: profileRow }, { data: settingsRow }] = await Promise.all([
    db.from("user_profile").select("*").eq("user_id", user.id).maybeSingle(),
    db.from("user_settings").select("*").eq("user_id", user.id).maybeSingle(),
  ]);

  if (!profileRow) return null;
  const profile = rowToProfile(profileRow as UserProfileRow);
  const settings = settingsRow
    ? rowToSettings(settingsRow as UserSettingsRow)
    : { id: "", ...DEFAULT_SETTINGS };
  return computeTargets(profile, settings);
}
