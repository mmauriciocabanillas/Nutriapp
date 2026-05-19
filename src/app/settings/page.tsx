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
  const [email, setEmail] = useState<string | null>(null);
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
    supabase.auth.getUser()
      .then(({ data }) => setEmail(data.user?.email ?? null))
      .catch(() => setEmail(null));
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
            <section className="account-card">
              <div className="profile-head">
                <div className="avatar">{profile.sex === 'female' ? '♀' : '♂'}</div>
                <div>
                  <span>Cuenta NutriApp</span>
                  <h2>{email ? email.split("@")[0] : "Tu perfil"}</h2>
                  <p>{email ?? "Email no disponible"}</p>
                </div>
              </div>
              <div className="profile-grid">
                <span>Edad <b>{profile.age} años</b></span>
                <span>Peso <b>{fmtWeight(profile.weightKg, settings.weightUnit)}</b></span>
                <span>Talla <b>{fmtHeight(profile.heightCm, settings.heightUnit)}</b></span>
                <span>Actividad <b>{ACTIVITY_LABELS[profile.activityLevel]}</b></span>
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
            <div className="section-title">
              <span>App</span>
              <h2>Notificaciones</h2>
            </div>
            <PushSettingsToggle />
          </section>
          <section className="extra-card actions-card">
            <div className="section-title">
              <span>Datos</span>
              <h2>Cuenta y exportacion</h2>
            </div>
            <button onClick={() => router.push("/settings/export")}>Exportar datos →</button>
            <button className="danger-action" onClick={handleSignOut} disabled={signingOut}>
              {signingOut ? "Cerrando sesión…" : "Cerrar sesión"}
            </button>
          </section>
        </>
      )}
      <style jsx>{`
        .settings-page { min-height: 100%; padding: 20px; display: flex; flex-direction: column; gap: 16px; color: var(--color-text-primary); background: var(--color-surface); }
        header { display: flex; align-items: center; gap: 12px; }
        header button { width: 38px; height: 38px; border: 0; border-radius: 9999px; background: var(--color-surface-2); }
        header p { margin: 0 0 3px; color: var(--color-text-secondary); font-size: 12px; text-transform: uppercase; letter-spacing: .08em; }
        header h1 { margin: 0; font-size: 24px; }
        .account-card, .extra-card, .recommendation-card { display: flex; flex-direction: column; gap: 12px; border-radius: 22px; background: var(--color-surface-2); padding: 16px; }
        .account-card { background: linear-gradient(180deg, var(--color-primary-light), #fff); border: 1px solid #d9f1e2; }
        .profile-head { display: flex; align-items: center; gap: 12px; }
        .avatar { display: grid; place-items: center; width: 50px; height: 50px; border-radius: 50%; background: var(--color-nav-bg); color: #fff; font-weight: 700; }
        .profile-head span, .section-title span { display: block; color: var(--color-text-secondary); font-size: 10px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; }
        .account-card h2, .extra-card h2 { margin: 2px 0 0; font-size: 16px; }
        .account-card p { margin: 2px 0 0; color: var(--color-text-secondary); font-size: 12px; }
        .profile-grid { display: flex; flex-wrap: wrap; gap: 8px; }
        .profile-grid span { display: flex; flex-direction: column; gap: 4px; min-width: calc(50% - 4px); border-radius: 16px; background: rgba(255,255,255,.72); padding: 10px; color: var(--color-text-secondary); font-size: 11px; }
        .profile-grid b { color: var(--color-text-primary); font-size: 13px; }
        .section-title { display: flex; flex-direction: column; gap: 2px; }
        .actions-card button { width: 100%; }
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
