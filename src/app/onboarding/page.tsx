"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ProfileForm } from "@/components/forms/ProfileForm";
import { ProgramReadyScreen } from "@/components/entry/ProgramReadyScreen";
import { getSettings } from "@/db/queries/settings";
import { computeTargets } from "@/lib/nutrition";
import type { NutritionTargets, UserProfile, UserSettings } from "@/db/types";
import { DEFAULT_SETTINGS } from "@/db/queries/settings";
import { SETTINGS_ID } from "@/db/queries/settings";

export default function OnboardingPage() {
  const router = useRouter();
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [savedProfile, setSavedProfile] = useState<UserProfile | null>(null);
  const [targets, setTargets] = useState<NutritionTargets | null>(null);
  const [preparing, setPreparing] = useState(false);

  useEffect(() => {
    getSettings()
      .then(setSettings)
      .catch(() =>
        setSettings({ id: SETTINGS_ID, ...DEFAULT_SETTINGS })
      );
  }, []);

  const handleSaved = async (profile: UserProfile) => {
    if (!settings) return;
    setPreparing(true);
    const computed = computeTargets(profile, settings);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setSavedProfile(profile);
    setTargets(computed);
    setPreparing(false);
  };

  if (preparing) {
    return (
      <div className="entry-screen entry-screen--preparing">
        <div className="preparing-spinner" />
        <h1>Preparando tu plan</h1>
        <p>Analizando tus datos reales...</p>
      </div>
    );
  }

  if (savedProfile && settings && targets) {
    return (
      <ProgramReadyScreen
        profile={savedProfile}
        settings={settings}
        targets={targets}
        onContinue={() => router.push("/dashboard")}
      />
    );
  }

  return (
    <div className="entry-screen entry-screen--onboarding">
      {/* Header */}
      <div className="entry-header entry-header--compact">
        <div className="entry-logo">◉</div>
        <p>Empecemos</p>
        <h1>Configura tu perfil</h1>
        <span>Solo usaremos datos que ya existen en tu perfil real.</span>
      </div>

      {/* Pasos visuales */}
      <div className="onboarding-progress">
        {["Perfil", "Objetivo", "Salud"].map((step, i) => (
          <div key={step}>
            <span className={i === 0 ? "active" : ""} />
            <p>{step}</p>
          </div>
        ))}
      </div>

      {/* Form */}
      <div className="onboarding-card">
        {settings ? (
          <ProfileForm
            settings={settings}
            onSaved={handleSaved}
          />
        ) : (
          <div className="flex items-center justify-center h-32">
            <div className="h-6 w-6 rounded-full border-2 border-accent border-t-transparent animate-spin" />
          </div>
        )}
      </div>

      <div className="onboarding-note">
        <strong>Qué calcularemos</strong>
        <span>Calorías objetivo, macros y ajustes según tu perfil real.</span>
      </div>
    </div>
  );
}
