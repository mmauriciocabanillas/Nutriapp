/**
 * Página raíz — aplica auth y luego decide onboarding/dashboard por usuario.
 */
import { createAuthServerClient, getCurrentUser } from "@/lib/supabase/auth";
import { SplashScreen } from "@/components/entry/SplashScreen";

async function hasProfile(userId: string): Promise<boolean> {
  const { data, error } = await createAuthServerClient()
    .from("user_profile")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(`hasProfile: ${error.message}`);
  }

  return !!data;
}

export default async function RootPage() {
  const user = await getCurrentUser();
  if (!user) {
    return <SplashScreen destination="/login" />;
  }

  const profileExists = await hasProfile(user.id);

  if (profileExists) {
    return <SplashScreen destination="/dashboard" />;
  } else {
    return <SplashScreen destination="/onboarding" />;
  }
}
