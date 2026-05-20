/**
 * Queries CRUD para `user_profile`, aisladas por usuario autenticado.
 */

import { supabase } from "@/db/supabase";
import {
  UserProfile,
  UserProfileRow,
  profileToRow,
  rowToProfile,
} from "@/db/types";

async function resolveUserId(userId?: string): Promise<string> {
  if (userId) return userId;
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error("Usuario no autenticado");
  return data.user.id;
}

export async function getProfile(userId?: string): Promise<UserProfile | null> {
  const ownerId = await resolveUserId(userId);
  const { data, error } = await supabase
    .from("user_profile")
    .select("*")
    .eq("user_id", ownerId)
    .maybeSingle();

  if (error) throw new Error(`getProfile: ${error.message}`);
  if (!data) return null;

  return rowToProfile(data as UserProfileRow);
}

export async function upsertProfile(
  userIdOrProfile: string | Omit<UserProfile, "id">,
  maybeProfile?: Omit<UserProfile, "id">
): Promise<UserProfile> {
  const ownerId = typeof userIdOrProfile === "string"
    ? userIdOrProfile
    : await resolveUserId();
  const profile = typeof userIdOrProfile === "string" ? maybeProfile : userIdOrProfile;
  if (!profile) throw new Error("Perfil requerido");

  const row = profileToRow({ ...profile, user_id: ownerId });

  const { data, error } = await supabase
    .from("user_profile")
    .upsert(row, { onConflict: "user_id" })
    .select()
    .single();

  if (error) throw new Error(`upsertProfile: ${error.message}`);

  return rowToProfile(data as UserProfileRow);
}

export async function deleteProfile(userId?: string): Promise<void> {
  const ownerId = await resolveUserId(userId);
  const { error } = await supabase
    .from("user_profile")
    .delete()
    .eq("user_id", ownerId);

  if (error) throw new Error(`deleteProfile: ${error.message}`);
}
