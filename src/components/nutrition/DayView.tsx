'use client';

import { useState, useEffect, useCallback } from 'react';
import { AddMealLogModal } from './AddMealLogModal';
import { FrequentMeals } from './FrequentMeals';
import { ConfidenceDot } from './ConfidenceDot';
import { getProfile } from '@/db/queries/profile';
import { getSettings } from '@/db/queries/settings';
import { computeTargets } from '@/lib/nutrition';
import { buildComplianceDay, type ComplianceTargets } from '@/lib/analytics/compliance';
import type { MealLog, DaySummary, MealType } from '@/types/nutrition';
import { MEAL_TYPE_LABELS, MEAL_TYPE_ICONS } from '@/types/nutrition';

interface DayViewProps {
  date: string;
}

const MEAL_ORDER: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export function DayView({ date }: DayViewProps) {
  const [logs, setLogs] = useState<MealLog[]>([]);
  const [summary, setSummary] = useState<DaySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [complianceTargets, setComplianceTargets] = useState<ComplianceTargets | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [logsRes, summaryRes] = await Promise.all([
        fetch(`/api/meal-logs?date=${date}`),
        fetch(`/api/day-summary/${date}`),
      ]);
      const logsData = await logsRes.json();
      const summaryData = await summaryRes.json();
      if (!logsRes.ok) throw new Error(logsData.error ?? 'No se pudo cargar el diario');
      if (!summaryRes.ok) throw new Error(summaryData.error ?? 'No se pudo cargar el resumen');
      setLogs(logsData.logs ?? []);
      setSummary(summaryData);
    } catch (e) {
      setLogs([]);
      setSummary(null);
      setError(e instanceof Error ? e.message : 'No se pudo cargar el diario');
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    Promise.all([getProfile(), getSettings()])
      .then(([profile, settings]) => {
        if (!profile) return;
        const targets = computeTargets(profile, settings);
        setComplianceTargets({
          targetCalories: targets.targetCalories,
          targetProteinG: targets.macros.proteinG,
        });
      })
      .catch(() => setComplianceTargets(null));
  }, []);

  async function handleDelete(id: string) {
    setDeletingId(id);
    await fetch(`/api/meal-logs/${id}`, { method: 'DELETE' });
    setDeletingId(null);
    loadData();
  }

  function groupByMealType(items: MealLog[]): Record<MealType, MealLog[]> {
    return MEAL_ORDER.reduce((acc, type) => {
      acc[type] = items.filter((log) => log.meal_type === type);
      return acc;
    }, {} as Record<MealType, MealLog[]>);
  }

  const grouped = groupByMealType(logs);
  const radius = 46;
  const circ = 2 * Math.PI * radius;
  const progressRatio = summary && complianceTargets?.targetCalories
    ? Math.min(Math.max(summary.total_kcal / complianceTargets.targetCalories, 0), 1)
    : 0;
  const dash = circ * (1 - progressRatio);
  const compliance = buildComplianceDay(date, summary, complianceTargets);
  const hasMealLogs = logs.length > 0 || (summary?.log_count ?? 0) > 0;
  const showEstimateWarning = hasMealLogs && Boolean(summary?.reliability && summary.reliability !== 'RELIABLE');

  const reliabilityColor: Record<string, string> = {
    RELIABLE: '#22c55e',
    PARTIAL: '#f59e0b',
    UNRELIABLE: '#ef4444',
  };

  return (
    <div className="day-view">
      {loading && (
        <div className="diary-loading" aria-live="polite">
          <span className="diary-loading__spinner" />
          <span>Cargando diario...</span>
        </div>
      )}

      {error && <div className="state-card state-card--error">{error}</div>}

      <div className="summary-card">
        <div className={`daily-status daily-status--${compliance.status}`}>
          {compliance.status === 'complete'
            ? '✓ Día completo'
            : compliance.status === 'partial'
              ? '• Día parcial'
              : '○ Día vacío'}
        </div>
        <svg className="calorie-ring" viewBox="0 0 100 100" focusable="false" tabIndex={-1} aria-hidden="true">
          <circle cx="50" cy="50" r={radius} className="ring__bg" />
          <circle
            cx="50"
            cy="50"
            r={radius}
            className="ring__fill"
            strokeDasharray={`${circ}`}
            strokeDashoffset={dash}
            transform="rotate(-90 50 50)"
          />
          <text x="50" y="46" className="ring__kcal" textAnchor="middle">
            {summary ? Math.round(summary.total_kcal) : '—'}
          </text>
          <text x="50" y="58" className="ring__label" textAnchor="middle">
            kcal registradas
          </text>
        </svg>

        <div className="macros">
          {[
            { label: 'Carbos', val: summary?.total_carbs_g, unit: 'g', color: 'var(--color-carbs)' },
            { label: 'Grasas', val: summary?.total_fat_g, unit: 'g', color: 'var(--color-fat)' },
            { label: 'Proteína', val: summary?.total_protein_g, unit: 'g', color: 'var(--color-protein)' },
          ].map((macro) => (
            <div className="macro" key={macro.label}>
              <span className="macro__val" style={{ color: macro.color }}>
                {macro.val != null ? `${macro.val.toFixed(1)}${macro.unit}` : '—'}
              </span>
              <span className="macro__label">{macro.label}</span>
            </div>
          ))}
        </div>

        {showEstimateWarning && summary?.reliability && (
          <div
            className="reliability-badge"
            style={{
              background: `${reliabilityColor[summary.reliability]}20`,
              color: reliabilityColor[summary.reliability],
            }}
          >
            {summary.reliability === 'PARTIAL'
              ? '⚠️ Datos parcialmente confiables'
              : '⚠️ Muchas estimaciones en el registro de hoy'}
          </div>
        )}
      </div>

      <FrequentMeals date={date} onApplied={loadData} />

      {!loading && !error && logs.length === 0 && (
        <div className="empty-state">
          <span>🍽️</span>
          <strong>No has registrado comidas hoy</strong>
          <p>Empieza agregando tu primera comida del día.</p>
        </div>
      )}

      {MEAL_ORDER.map((type) => (
        <div className="meal-section" key={type}>
          <div className="meal-section__header">
            <span className="meal-section__icon">{MEAL_TYPE_ICONS[type]}</span>
            <span className="meal-section__title">{MEAL_TYPE_LABELS[type]}</span>
            <span className="meal-section__kcal">
              {grouped[type].reduce((sum, log) => sum + (log.kcal ?? 0), 0).toFixed(0)} kcal
            </span>
          </div>

          {grouped[type].length === 0 ? (
            <p className="meal-section__empty">Sin registros</p>
          ) : (
            <ul className="meal-list">
              {grouped[type].map((log) => (
                <li className="meal-item" key={log.id}>
                  <ConfidenceDot level={log.confidence} />
                  <div className="meal-item__info">
                    <span className="meal-item__name">
                      {log.food?.name ?? log.recipe?.name ?? 'Alimento'}
                    </span>
                    <span className="meal-item__details">
                      {log.grams}g · {log.kcal?.toFixed(0)} kcal
                    </span>
                  </div>
                  <button
                    className="meal-item__delete"
                    onClick={() => handleDelete(log.id)}
                    disabled={deletingId === log.id}
                    aria-label="Eliminar"
                  >
                    {deletingId === log.id ? '…' : '✕'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}

      <div className="diary-end-cap" aria-hidden="true">
        <span className="diary-end-cap__line" />
      </div>

      <button className="fab" onClick={() => setShowAddModal(true)} aria-label="Agregar comida">
        +
      </button>

      {showAddModal && (
        <AddMealLogModal
          date={date}
          onSaved={() => { setShowAddModal(false); loadData(); }}
          onClose={() => setShowAddModal(false)}
        />
      )}

      <style jsx>{`
        .day-view {
          position: relative;
          padding: 1rem 1.25rem 0;
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }
        .diary-loading {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          align-self: center;
          min-height: 28px;
          color: var(--color-text-secondary);
          font-size: 12px;
        }
        .diary-loading__spinner {
          width: 14px;
          height: 14px;
          border: 2px solid var(--color-primary);
          border-top-color: transparent;
          border-radius: 9999px;
          animation: spin 0.7s linear infinite;
        }
        .state-card {
          padding: 0.875rem 1rem;
          background: var(--color-surface-2);
          color: var(--color-text-secondary);
          border: 1px solid var(--color-surface-3);
          border-radius: 0.875rem;
          font-size: 0.875rem;
        }
        .state-card--error { color: #ef4444; }
        .summary-card {
          display: flex; flex-direction: column; align-items: center; gap: 1rem;
          padding: 1.5rem; background: var(--color-primary-light);
          border-radius: 1.5rem;
        }
        .daily-status {
          align-self: stretch;
          border-radius: 9999px;
          padding: 8px 12px;
          text-align: center;
          font-size: 12px;
          font-weight: 600;
        }
        .daily-status--empty { background: var(--color-surface); color: var(--color-text-secondary); }
        .daily-status--partial { background: #fff7ed; color: #c2410c; }
        .daily-status--complete { background: var(--color-surface); color: var(--color-primary-dark); }
        .calorie-ring {
          display: block;
          width: 120px;
          height: 120px;
          border: 0;
          outline: none;
          box-shadow: none;
          overflow: visible;
        }
        .calorie-ring:focus,
        .calorie-ring:focus-visible {
          border: 0;
          outline: none;
          box-shadow: none;
        }
        .ring__bg { fill: none; stroke: rgba(61, 187, 110, 0.18); stroke-width: 8; }
        .ring__fill {
          fill: none; stroke: var(--color-primary); stroke-width: 8;
          stroke-linecap: round; transition: stroke-dashoffset 0.5s ease;
        }
        .ring__kcal { font-size: 18px; font-weight: 700; fill: var(--color-text-primary); }
        .ring__label { font-size: 8px; fill: var(--color-text-secondary); }
        .macros { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.75rem; width: 100%; }
        .macro { display: flex; flex-direction: column; align-items: center; }
        .macro__val { font-size: 1rem; font-weight: 700; }
        .macro__label { font-size: 0.65rem; color: var(--color-text-secondary); text-align: center; }
        .reliability-badge {
          width: 100%; text-align: center; padding: 0.5rem 1rem;
          border-radius: 0.625rem; font-size: 0.8rem; font-weight: 500;
        }
        .empty-state {
          display: flex; flex-direction: column; align-items: center; gap: 6px;
          padding: 18px; border-radius: 18px; background: var(--color-surface-2);
          text-align: center;
        }
        .empty-state span { font-size: 24px; }
        .empty-state strong { font-size: 15px; }
        .empty-state p { margin: 0; color: var(--color-text-secondary); font-size: 13px; }
        .meal-section {
          background: var(--color-surface-2); border-radius: 1.125rem; overflow: hidden;
        }
        .meal-section__header {
          display: flex; align-items: center; gap: 0.5rem;
          padding: 0.875rem 1rem; border-bottom: 1px solid var(--color-surface-3);
        }
        .meal-section__icon { font-size: 1.125rem; }
        .meal-section__title { font-weight: 600; font-size: 0.9rem; flex: 1; }
        .meal-section__kcal { font-size: 0.8rem; color: var(--color-text-secondary); font-weight: 500; }
        .meal-section__empty { padding: 0.75rem 1rem; font-size: 0.85rem; color: var(--color-text-secondary); margin: 0; }
        .meal-list { margin: 0; padding: 0; list-style: none; }
        .meal-item {
          display: flex; align-items: center; gap: 0.75rem;
          padding: 0.75rem 1rem; border-bottom: 1px solid var(--color-surface-3);
        }
        .meal-item:last-child { border-bottom: none; }
        .meal-item__info { flex: 1; display: flex; flex-direction: column; }
        .meal-item__name { font-size: 0.875rem; font-weight: 500; }
        .meal-item__details { font-size: 0.75rem; color: var(--color-text-secondary); }
        .meal-item__delete {
          background: none; border: none; color: var(--color-text-secondary);
          cursor: pointer; font-size: 0.875rem; padding: 0.25rem;
        }
        .fab {
          position: sticky;
          bottom: calc(var(--bottom-nav-height) + var(--bottom-nav-margin-b) + env(safe-area-inset-bottom, 0px) + 6px);
          z-index: 15;
          align-self: flex-end;
          flex-shrink: 0;
          margin-top: 0.25rem;
          margin-bottom: 0.5rem;
          width: 3.5rem; height: 3.5rem; border-radius: 50%;
          background: var(--color-nav-bg); color: #fff; border: none;
          font-size: 1.75rem; line-height: 1; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          box-shadow: 0 8px 20px rgba(22, 41, 32, 0.18);
        }
        .diary-end-cap {
          display: flex;
          justify-content: center;
          padding: 0.25rem 0 0.15rem;
        }
        .diary-end-cap__line {
          width: 3rem;
          height: 0.25rem;
          border-radius: 999px;
          background: rgba(66, 95, 78, 0.16);
        }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
