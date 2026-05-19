'use client';

import { useState, type FormEvent } from 'react';

interface WeightLogPanelProps {
  onSaved: () => void;
  history?: {
    count: number;
    latestWeightKg: number | null;
    changeKg: number | null;
  };
}

const today = new Date().toISOString().slice(0, 10);

export function WeightLogPanel({ onSaved, history }: WeightLogPanelProps) {
  const [date, setDate] = useState(today);
  const [weightKg, setWeightKg] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsedWeight = Number(weightKg);

    if (!date || !Number.isFinite(parsedWeight) || parsedWeight <= 0) {
      setError('Ingresa una fecha y un peso válidos.');
      return;
    }

    setLoading(true);
    setError('');
    setSaved(false);

    try {
      const res = await fetch('/api/weight-logs/batch', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ logged_at: date, weight_kg: parsedWeight }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'No se pudo guardar el peso.');
      }

      setSaved(true);
      onSaved();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo guardar el peso.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="weight-log-panel">
      <div className="panel-head">
        <div>
          <p>Peso</p>
          <h3>Registrar peso</h3>
        </div>
        {history && (
          <span>
            {history.count === 0
              ? 'Sin historial'
              : history.count === 1
                ? '1 registro'
                : `${history.count} registros`}
          </span>
        )}
      </div>
      {history && (
        <div className="weight-state">
          {history.count === 0 && 'Registra tu peso para ver tu progreso.'}
          {history.count === 1 && history.latestWeightKg !== null && `Peso actual: ${history.latestWeightKg} kg. Falta mas historial para ver tendencia.`}
          {history.count >= 2 && `Tendencia del mes: ${history.changeKg !== null && history.changeKg > 0 ? '+' : ''}${history.changeKg ?? 0} kg.`}
        </div>
      )}
      <form onSubmit={handleSubmit}>
        <label>
          <span>Fecha</span>
          <input type="date" value={date} max={today} onChange={(event) => setDate(event.target.value)} />
        </label>
        <label>
          <span>kg</span>
          <input
            type="number"
            min="1"
            step="0.1"
            value={weightKg}
            onChange={(event) => setWeightKg(event.target.value)}
            placeholder="Ej. 72.4"
          />
        </label>
        <button disabled={loading}>{loading ? 'Guardando…' : 'Guardar'}</button>
      </form>
      {saved && !error && <small>Guardado.</small>}
      {error && <small className="error">{error}</small>}

      <style jsx>{`
        .weight-log-panel { display: flex; flex-direction: column; gap: 12px; border-radius: 22px; background: var(--color-surface-2); padding: 16px; }
        .panel-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
        .panel-head > span { border-radius: 9999px; background: var(--color-primary-light); color: var(--color-primary-dark); padding: 6px 10px; font-size: 11px; font-weight: 800; white-space: nowrap; }
        p { margin: 0 0 3px; color: var(--color-text-secondary); font-size: 11px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; }
        h3 { margin: 0; font-size: 16px; }
        .weight-state { border-radius: 16px; background: #fff; border: 1px solid var(--color-surface-3); padding: 12px; color: var(--color-text-secondary); font-size: 12px; line-height: 1.35; }
        .weight-state::before { content: ""; display: inline-block; width: 7px; height: 7px; margin-right: 7px; border-radius: 9999px; background: var(--color-primary); vertical-align: 1px; }
        form { display: grid; grid-template-columns: 1fr 1fr auto; gap: 8px; align-items: end; }
        label { display: flex; flex-direction: column; gap: 4px; color: var(--color-text-secondary); font-size: 12px; }
        input { width: 100%; border: 1px solid var(--color-surface-3); border-radius: 12px; background: var(--color-surface); padding: 10px; color: var(--color-text-primary); }
        button { border: 0; border-radius: 9999px; background: var(--color-primary); color: #fff; padding: 11px 14px; font-weight: 700; }
        button:disabled { opacity: .6; }
        small { color: var(--color-primary-dark); font-size: 12px; }
        .error { color: #dc2626; }
      `}</style>
    </section>
  );
}
