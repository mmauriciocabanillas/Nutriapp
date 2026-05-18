"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SettingsForm } from "@/components/forms/SettingsForm";
import { getSettings } from "@/db/queries/settings";
import { getProfile } from "@/db/queries/profile";
import { PushSettingsToggle } from "@/components/push/PushNotificationManager";
import { BMIChip } from "@/components/metrics/BMIChip";
import type { UserProfile, UserSettings } from "@/db/types";

export default function SettingsPage() {
  const router = useRouter();
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getSettings(), getProfile()])
      .then(([nextSettings, nextProfile]) => {
        setSettings(nextSettings);
        setProfile(nextProfile);
      })
      .catch((err) => setError(err.message));
  }, []);

  return (
    <div className="settings-page">
      <header className="settings-header">
        <button onClick={() => router.back()} aria-label="Volver">←</button>
        <div>
          <p>Ajustes</p>
          <h1>Configuración</h1>
        </div>
      </header>

      {error ? (
        <div className="settings-error">Error cargando configuración: {error}</div>
      ) : settings ? (
        <div className="settings-content">
          {profile && (
            <BMIChip weightKg={profile.weightKg} heightCm={profile.heightCm} />
          )}
          <SettingsForm initialSettings={settings} />
          <section className="settings-extra">
            <h2>Notificaciones</h2>
            <PushSettingsToggle />
          </section>
          <button className="export-link" onClick={() => router.push("/settings/export")}>
            Exportar datos →
          </button>
        </div>
      ) : (
        <div className="settings-loading">
          <div />
        </div>
      )}

      <style jsx>{`
        .settings-page {
          min-height: 100%;
          padding: 1.25rem;
          background: var(--color-surface);
          color: var(--color-text-primary);
        }
        .settings-header {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 20px;
        }
        .settings-header button {
          width: 36px;
          height: 36px;
          border: 1px solid var(--color-surface-3);
          border-radius: 9999px;
          background: var(--color-surface-2);
        }
        .settings-header p {
          margin: 0 0 3px;
          color: var(--color-text-secondary);
          font-size: 11px;
          font-weight: 600;
          letter-spacing: .12em;
          text-transform: uppercase;
        }
        .settings-header h1 {
          margin: 0;
          font-size: 1.5rem;
          font-weight: 700;
        }
        .settings-content {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .settings-extra {
          border-radius: 1rem;
          background: var(--color-surface-2);
          padding: 1rem;
        }
        .settings-extra h2 {
          margin: 0 0 12px;
          font-size: 14px;
          font-weight: 600;
        }
        .export-link {
          border: 0;
          border-radius: 9999px;
          background: var(--color-nav-bg);
          color: #fff;
          padding: 0.9rem 1rem;
          font-weight: 600;
        }
        .settings-error {
          border-radius: 1rem;
          background: #fef2f2;
          color: #dc2626;
          padding: 1rem;
          font-size: .875rem;
        }
        .settings-loading {
          display: flex;
          align-items: center;
          justify-content: center;
          height: 8rem;
        }
        .settings-loading div {
          width: 1.5rem;
          height: 1.5rem;
          border-radius: 9999px;
          border: 2px solid var(--color-surface-3);
          border-top-color: var(--color-primary);
          animation: spin .7s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
