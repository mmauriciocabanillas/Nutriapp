/**
 * Queries CRUD para `user_settings`, aisladas por usuario autenticado.
 */

import { supabase } from "@/db/supabase";
import {
  UserSettings,
  UserSettingsRow,
  settingsToRow,
  rowToSettings,
} from "@/db/types";

export const DEFAULT_SETTINGS: Omit<UserSettings, "id"> = {
  weightUnit: "kg",
  heightUnit: "cm",
  macroPct: { protein: 30, fat: 30, carbs: 40 },
  maxDeficitKcal: 500,
  maxSurplusKcal: 300,
  minCaloriesKcal: 1200,
  notificationsEnabled: false,
};

async function resolveUserId(userId?: string): Promise<string> {
  if (userId) return userId;
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error("Usuario no autenticado");
  return data.user.id;
}

export async function getSettings(userId?: string): Promise<UserSettings> {
  const ownerId = await resolveUserId(userId);
  const { data, error } = await supabase
    .from("user_settings")
    .select("*")
    .eq("user_id", ownerId)
    .maybeSingle();

  if (error) throw new Error(`getSettings: ${error.message}`);

  if (!data) {
    return { id: "", ...DEFAULT_SETTINGS };
  }

  return rowToSettings(data as UserSettingsRow);
}

export async function upsertSettings(
  userIdOrSettings: string | Omit<UserSettings, "id">,
  maybeSettings?: Omit<UserSettings, "id">
): Promise<UserSettings> {
  const ownerId = typeof userIdOrSettings === "string"
    ? userIdOrSettings
    : await resolveUserId();
  const settings = typeof userIdOrSettings === "string" ? maybeSettings : userIdOrSettings;
  if (!settings) throw new Error("Settings requeridos");

  const row = settingsToRow({ ...settings, user_id: ownerId });

  const { data, error } = await supabase
    .from("user_settings")
    .upsert(row, { onConflict: "user_id" })
    .select()
    .single();

  if (error) throw new Error(`upsertSettings: ${error.message}`);

  return rowToSettings(data as UserSettingsRow);
}
