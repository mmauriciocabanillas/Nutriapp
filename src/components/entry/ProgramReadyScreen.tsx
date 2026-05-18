"use client";

import { Button } from "@/components/ui/Button";
import type { NutritionTargets, UserProfile, UserSettings } from "@/db/types";

interface ProgramReadyScreenProps {
  profile: UserProfile;
  settings: UserSettings;
  targets: NutritionTargets;
  onContinue: () => void;
}

const MACROS = [
  { key: "carbs" as const, label: "Carbos", color: "var(--color-carbs, #e85555)" },
  { key: "fat" as const, label: "Grasa", color: "var(--color-fat, #f5a623)" },
  { key: "protein" as const, label: "Proteína", color: "var(--color-protein, #9b59b6)" },
];

export function ProgramReadyScreen({
  profile,
  settings,
  targets,
  onContinue,
}: ProgramReadyScreenProps) {
  const macroTotal =
    targets.macros.proteinKcal + targets.macros.fatKcal + targets.macros.carbsKcal;

  return (
    <div className="entry-screen entry-screen--ready">
      <button className="ready-close" onClick={onContinue} aria-label="Ir al inicio">
        ×
      </button>

      <header className="ready-header">
        <p>Programa listo</p>
        <h1>Tu plan personal ya está calculado</h1>
        <span>Usando únicamente los datos reales de tu perfil.</span>
      </header>

      <section className="ready-highlight">
        <div>
          <span>Peso actual</span>
          <strong>
            {profile.weightKg} {settings.weightUnit}
          </strong>
        </div>
        <div>
          <span>Objetivo</span>
          <strong>
            {profile.goal === "cut"
              ? "Déficit"
              : profile.goal === "bulk"
                ? "Superávit"
                : "Mantener"}
          </strong>
        </div>
      </section>

      <section className="ready-stats">
        <div>
          <span>BMR</span>
          <strong>{targets.bmr}</strong>
        </div>
        <div>
          <span>TDEE</span>
          <strong>{targets.tdee}</strong>
        </div>
        <div>
          <span>{targets.deficit < 0 ? "Déficit" : "Superávit"}</span>
          <strong>{Math.abs(targets.deficit)}</strong>
        </div>
      </section>

      <section className="ready-card">
        <p>Recomendación nutricional</p>
        <strong>{targets.targetCalories.toLocaleString("es-PE")}</strong>
        <span>kcal / día</span>

        <div className="macro-stack">
          {MACROS.map(({ key, label, color }) => {
            const kcal = targets.macros[`${key}Kcal`];
            const pct = Math.round((kcal / macroTotal) * 100);
            return (
              <div key={key} className="macro-row">
                <div className="macro-meta">
                  <span>{label}</span>
                  <strong>{pct}%</strong>
                </div>
                <div className="macro-track">
                  <div style={{ width: `${pct}%`, background: color }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="ready-guide">
        <h2>Cómo usarlo bien</h2>
        <div className="ready-guide-grid">
          <span>Registra tus comidas</span>
          <span>Balancea tus macros</span>
          <span>Actualiza tu peso</span>
          <span>Revisa tu diario</span>
        </div>
      </section>

      <Button onClick={onContinue} fullWidth size="lg" className="lifefit-primary-button">
        Explorar inicio
      </Button>
    </div>
  );
}
