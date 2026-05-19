"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/db/supabase";
import { SettingsForm } from "@/components/forms/SettingsForm";
import { getSettings } from "@/db/queries/settings";
import { getProfile } from "@/db/queries/profile";
import { PushSettingsToggle } from "@/components/push/PushNotificationManager";
import { BMIChip } from "@/components/metrics/BMIChip";
import { fmtHeight, fmtWeight } from "@/lib/utils";
import { ACTIVITY_LABELS, computeTargets } from "@/lib/nutrition";
import type { UserProfile, UserSettings } from "@/db/types";

export default function SettingsPage() {
  const router = useRouter();
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const targets = profile && settings ? computeTargets(profile, settings) : null;

  useEffect(() => {
    Promise.all([getSettings(), getProfile()])
      .then(([nextSettings, nextProfile]) => {
        setSettings(nextSettings);
        setProfile(nextProfile);
      })
      .catch((err) => setError(err.message));
  }, []);

  async function handleSignOut() {
    setSigningOut(true);
    const { error: signOutError } = await supabase.auth.signOut();
    setSigningOut(false);
    if (signOutError) {
      setError(signOutError.message);
      return;
    }
    router.refresh();
    router.push("/login");
  }

  return (
    <main className="settings-page">
      <header>
        <button onClick={() => router.back()} aria-label="Volver">←</button>
        <div><p>Perfil</p><h1>Configuración</h1></div>
      </header>
      {error && <p className="state error">Error cargando configuración: {error}</p>}
      {!error && !settings && <p className="state">Cargando configuración…</p>}
      {!error && settings && (
        <>
          {profile && (
            <section className="profile-card">
              <div className="profile-head">
                <div className="avatar">{profile.sex === 'female' ? '♀' : '♂'}</div>
                <div>
                  <h2>Tu perfil</h2>
                  <p>{profile.age} años · {ACTIVITY_LABELS[profile.activityLevel]}</p>
                </div>
              </div>
              <div className="profile-grid">
                <span>Peso <b>{fmtWeight(profile.weightKg, settings.weightUnit)}</b></span>
                <span>Talla <b>{fmtHeight(profile.heightCm, settings.heightUnit)}</b></span>
                <span>Objetivo <b>{profile.goal === 'cut' ? 'Bajar' : profile.goal === 'bulk' ? 'Ganar' : 'Mantener'}</b></span>
              </div>
            </section>
          )}
          {profile && <BMIChip weightKg={profile.weightKg} heightCm={profile.heightCm} />}
          {profile && targets && (
            <section className="recommendation-card">
              <h2>Recomendación nutricional</h2>
              <strong>{targets.targetCalories}</strong>
              <span>kcal / día</span>
              <div>
                <em>Proteína {targets.macros.proteinG}g</em>
                <em>Carbos {targets.macros.carbsG}g</em>
                <em>Grasas {targets.macros.fatG}g</em>
              </div>
            </section>
          )}
          <SettingsForm initialSettings={settings} />
          <section className="extra-card">
            <h2>App</h2>
            <div className="row"><span>Notificaciones</span><PushSettingsToggle /></div>
            <button onClick={() => router.push("/settings/export")}>Exportar datos →</button>
            <button className="danger-action" onClick={handleSignOut} disabled={signingOut}>
              {signingOut ? "Cerrando sesión…" : "Cerrar sesión"}
            </button>
          </section>
        </>
      )}
      <style jsx>{`
        .settings-page { min-height: 100%; padding: 20px; display: flex; flex-direction: column; gap: 16px; color: var(--color-text-primary); }
        header { display: flex; align-items: center; gap: 12px; }
        header button { width: 38px; height: 38px; border: 0; border-radius: 9999px; background: var(--color-surface-2); }
        header p { margin: 0 0 3px; color: var(--color-text-secondary); font-size: 12px; text-transform: uppercase; letter-spacing: .08em; }
        header h1 { margin: 0; font-size: 24px; }
        .profile-card, .extra-card, .recommendation-card { display: flex; flex-direction: column; gap: 12px; border-radius: 20px; background: var(--color-surface-2); padding: 16px; }
        .profile-head { display: flex; align-items: center; gap: 12px; }
        .avatar { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: var(--color-primary-light); color: var(--color-primary-dark); font-weight: 700; }
        .profile-card h2, .extra-card h2 { margin: 0; font-size: 16px; }
        .profile-card p { margin: 2px 0 0; color: var(--color-text-secondary); font-size: 13px; }
        .profile-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
        .profile-grid span { display: flex; flex-direction: column; gap: 4px; color: var(--color-text-secondary); font-size: 11px; }
        .profile-grid b { color: var(--color-text-primary); font-size: 13px; }
        .row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
        .recommendation-card h2 { margin: 0; font-size: 16px; }
        .recommendation-card strong { font-size: 28px; line-height: 1; }
        .recommendation-card span { color: var(--color-text-secondary); font-size: 12px; }
        .recommendation-card div { display: flex; flex-wrap: wrap; gap: 8px; }
        .recommendation-card em { border-radius: 9999px; background: var(--color-surface); padding: 6px 10px; color: var(--color-text-secondary); font-size: 12px; font-style: normal; }
        .extra-card button { border: 0; border-radius: 9999px; background: var(--color-nav-bg); color: #fff; padding: 12px; font-weight: 600; }
        .extra-card .danger-action { background: #fef2f2; color: #b91c1c; }
        .extra-card .danger-action:disabled { opacity: .6; }
        .state { margin: 0; border-radius: 16px; background: var(--color-surface-2); padding: 16px; color: var(--color-text-secondary); }
        .state.error { background: #fef2f2; color: #dc2626; }
      `}</style>
    </main>
  );
}
