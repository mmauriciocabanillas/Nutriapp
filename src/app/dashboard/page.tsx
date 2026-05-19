"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { AppLoadingScreen } from "@/components/entry/AppLoadingScreen";
import { computeTargets } from "@/lib/nutrition";
import { getProfile } from "@/db/queries/profile";
import { getSettings } from "@/db/queries/settings";
import type { NutritionTargets, UserProfile, UserSettings } from "@/db/types";
import type { DaySummary, MealLog, MealType } from "@/types/nutrition";
import { MEAL_TYPE_ICONS, MEAL_TYPE_LABELS } from "@/types/nutrition";
import type { Habit, Recipe } from "@/types/nutrition";

const MEAL_ORDER: MealType[] = ["breakfast", "lunch", "dinner", "snack"];

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function DashboardPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [targets, setTargets] = useState<NutritionTargets | null>(null);
  const [summary, setSummary] = useState<DaySummary | null>(null);
  const [logs, setLogs] = useState<MealLog[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [redirecting, setRedirecting] = useState(false);
  const [dayError, setDayError] = useState("");

  useEffect(() => {
    const date = todayIso();
    Promise.all([
      getProfile(),
      getSettings(),
      fetch(`/api/day-summary/${date}`),
      fetch(`/api/meal-logs?date=${date}`),
      fetch("/api/habits"),
      fetch("/api/recipes"),
    ])
      .then(async ([nextProfile, nextSettings, summaryRes, logsRes, habitsRes, recipesRes]) => {
        if (!nextProfile) {
          setRedirecting(true);
          router.push("/onboarding");
          return;
        }
        setProfile(nextProfile);
        setSettings(nextSettings);
        setTargets(computeTargets(nextProfile, nextSettings));

        const summaryData = await summaryRes.json();
        const logsData = await logsRes.json();
        const habitsData = await habitsRes.json();
        const recipesData = await recipesRes.json();
        if (!summaryRes.ok || !logsRes.ok || !habitsRes.ok || !recipesRes.ok) {
          setDayError(summaryData.error ?? logsData.error ?? habitsData.error ?? recipesData.error ?? "No se pudo cargar el día");
          return;
        }
        setSummary(summaryData);
        setLogs(logsData.logs ?? []);
        setHabits(habitsData.habits ?? []);
        setRecipes(recipesData.recipes ?? []);
      })
      .catch(() => setDayError("No se pudo cargar el resumen de hoy"))
      .finally(() => setLoading(false));
  }, [router]);

  if (loading || redirecting) {
    return <AppLoadingScreen />;
  }

  if (!profile || !settings || !targets) return null;

  const kcal = summary?.total_kcal ?? 0;
  const remaining = Math.max(targets.targetCalories - kcal, 0);
  const progress = Math.min((kcal / targets.targetCalories) * 100, 100);
  const mealGroups = MEAL_ORDER.map((type) => {
    const items = logs.filter((log) => log.meal_type === type);
    return {
      type,
      count: items.length,
      kcal: items.reduce((sum, item) => sum + (item.kcal ?? 0), 0),
    };
  });

  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <div>
          <p>{format(new Date(), "EEEE, d MMMM", { locale: es })}</p>
          <h1>Buenos días</h1>
        </div>
        <button onClick={() => router.push("/settings")} aria-label="Configuración">⚙</button>
      </header>

      <section className="hero-card">
        <div className="hero-ring" style={{ "--progress": `${progress}%` } as React.CSSProperties}>
          <div>
            <span>Calorías</span>
            <strong>{summary ? Math.round(kcal) : "—"}</strong>
            <small>de {targets.targetCalories} kcal</small>
          </div>
        </div>
        <p>{summary ? `${remaining} kcal restantes según tu plan real.` : "Aún no hay registros para hoy."}</p>
      </section>

      <section className="macro-grid">
        {[
          { label: "Carbos", value: summary?.total_carbs_g, target: targets.macros.carbsG, color: "var(--color-carbs)" },
          { label: "Grasas", value: summary?.total_fat_g, target: targets.macros.fatG, color: "var(--color-fat)" },
          { label: "Proteína", value: summary?.total_protein_g, target: targets.macros.proteinG, color: "var(--color-protein)" },
        ].map((macro) => {
          const current = macro.value ?? 0;
          const pct = macro.target ? Math.min((current / macro.target) * 100, 100) : 0;
          return (
            <Card key={macro.label} className="macro-card">
              <span>{macro.label}</span>
              <strong>{macro.value != null ? `${macro.value.toFixed(1)}g` : "—"}</strong>
              <div><i style={{ width: `${pct}%`, background: macro.color }} /></div>
              <small>{macro.target}g meta</small>
            </Card>
          );
        })}
      </section>

      <section className="meal-summary">
        <div className="section-head">
          <h2>Today's Meal</h2>
          <button onClick={() => router.push("/diary")}>Ver diario</button>
        </div>
        {dayError ? (
          <p className="state error">{dayError}</p>
        ) : (
          <div className="meal-list">
            {mealGroups.map((meal) => (
              <button key={meal.type} onClick={() => router.push("/diary")}>
                <span className="meal-icon">{MEAL_TYPE_ICONS[meal.type]}</span>
                <b>{MEAL_TYPE_LABELS[meal.type]}</b>
                <em>{meal.count > 0 ? `${meal.count} registro${meal.count === 1 ? "" : "s"}` : "Sin registros"}</em>
                <strong>{meal.kcal.toFixed(0)} kcal</strong>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="quick-access">
        <div className="section-head">
          <h2>Frecuentes y guardadas</h2>
          <button onClick={() => router.push("/recipes")}>Ver recetas</button>
        </div>
        <div className="quick-grid">
          <div>
            <span>Frecuentes</span>
            {habits.length > 0 ? (
              habits.slice(0, 2).map((habit) => <b key={habit.id}>{habit.label}</b>)
            ) : (
              <em>Aún sin hábitos detectados</em>
            )}
          </div>
          <div>
            <span>Recetas guardadas</span>
            {recipes.length > 0 ? (
              recipes.slice(0, 2).map((recipe) => <b key={recipe.id}>{recipe.name}</b>)
            ) : (
              <em>Aún sin recetas guardadas</em>
            )}
          </div>
        </div>
      </section>

      <div className="dashboard-actions">
        <Button onClick={() => router.push("/diary")}>Registrar comida</Button>
        <Button variant="secondary" onClick={() => router.push("/recipes")}>Mis recetas</Button>
      </div>

      <style jsx>{`
        .dashboard-page { min-height: 100%; padding: 20px; display: flex; flex-direction: column; gap: 16px; color: var(--color-text-primary); background: var(--color-surface); }
        .dashboard-header { display: flex; align-items: center; justify-content: space-between; }
        .dashboard-header p { margin: 0 0 4px; color: var(--color-text-secondary); font-size: 12px; text-transform: capitalize; }
        .dashboard-header h1 { margin: 0; font-size: 28px; line-height: 1.1; }
        .dashboard-header button { width: 38px; height: 38px; border: 0; border-radius: 9999px; background: var(--color-surface-2); }
        .hero-card { display: flex; flex-direction: column; align-items: center; gap: 14px; border-radius: 28px; background: linear-gradient(180deg, var(--color-primary-light), #fff); border: 1px solid #d9f1e2; padding: 22px 18px; text-align: center; }
        .hero-ring { display: grid; place-items: center; width: 210px; height: 210px; border-radius: 50%; background: conic-gradient(var(--color-primary) var(--progress), rgba(61,187,110,.14) 0); box-shadow: inset 0 0 0 10px rgba(255,255,255,.65); }
        .hero-ring > div { display: flex; width: 164px; height: 164px; flex-direction: column; align-items: center; justify-content: center; border-radius: 50%; background: var(--color-surface); box-shadow: 0 10px 28px rgba(22,41,32,.08); }
        .hero-ring span, .hero-ring small { color: var(--color-text-secondary); font-size: 12px; }
        .hero-ring strong { font-size: 42px; line-height: 1; letter-spacing: 0; }
        .hero-card p { margin: 0; color: var(--color-text-secondary); font-size: 13px; }
        .macro-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
        :global(.macro-card) { display: flex; flex-direction: column; gap: 7px; border: 1px solid var(--color-surface-3); background: #fff; }
        .macro-card span, .macro-card small { color: var(--color-text-secondary); font-size: 11px; }
        .macro-card strong { font-size: 16px; }
        .macro-card div { height: 6px; overflow: hidden; border-radius: 9999px; background: var(--color-surface-3); }
        .macro-card i { display: block; height: 100%; border-radius: inherit; }
        .meal-summary { display: flex; flex-direction: column; gap: 10px; }
        .section-head { display: flex; justify-content: space-between; align-items: center; }
        .section-head h2 { margin: 0; font-size: 17px; }
        .section-head button { border: 0; background: transparent; color: var(--color-primary-dark); font-weight: 600; font-size: 13px; }
        .meal-list { display: flex; flex-direction: column; gap: 8px; }
        .meal-list button { display: grid; grid-template-columns: auto 1fr auto; gap: 4px 10px; align-items: center; border: 1px solid var(--color-surface-3); border-radius: 20px; background: #fff; padding: 14px; text-align: left; box-shadow: 0 8px 20px rgba(22,41,32,.04); }
        .meal-icon { grid-row: span 2; display: grid; place-items: center; width: 38px; height: 38px; border-radius: 50%; background: var(--color-primary-light); font-size: 19px; }
        .meal-list b { font-size: 14px; }
        .meal-list em { color: var(--color-text-secondary); font-size: 12px; font-style: normal; }
        .meal-list strong { grid-row: span 2; font-size: 13px; }
        .quick-access { display: flex; flex-direction: column; gap: 10px; }
        .quick-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .quick-grid div { display: flex; flex-direction: column; gap: 6px; border-radius: 18px; background: var(--color-surface-2); padding: 14px; }
        .quick-grid span { color: var(--color-text-secondary); font-size: 11px; text-transform: uppercase; letter-spacing: .06em; }
        .quick-grid b { font-size: 13px; }
        .quick-grid em { color: var(--color-text-secondary); font-size: 12px; font-style: normal; }
        .dashboard-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .state.error { color: #ef4444; font-size: 13px; }
      `}</style>
    </main>
  );
}
