'use client';

import { ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer, Legend } from 'recharts';
import { format, parseISO } from 'date-fns';
import type { MonthAnalytics } from '@/lib/analytics';

export default function MonthChart({ data }: { data: MonthAnalytics }) {
  const chartData = data.days.map((day) => ({
    label: format(parseISO(day.date), 'd'),
    kcal: day.kcal ?? undefined,
    weight_kg: day.weight_kg ?? undefined,
  }));
  const hasWeight = data.days.some((day) => day.weight_kg !== null);
  const weightDays = data.days.filter((day) => day.weight_kg !== null);
  const hasCalories = data.days.some((day) => day.kcal !== null);
  const firstWeight = weightDays[0]?.weight_kg ?? null;
  const latestWeight = weightDays[weightDays.length - 1]?.weight_kg ?? null;

  return (
    <div className="month-root">
      <div className="summary-grid">
        <Summary label="Promedio" value={`${Math.round(data.avg_kcal)} kcal`} />
        <Summary label="Meta" value={data.goal_kcal !== null ? `${data.goal_kcal} kcal` : 'Sin meta'} />
        <Summary label="Peso prom." value={data.avg_weight_kg !== null ? `${data.avg_weight_kg} kg` : '—'} />
        <Summary label="Cambio" value={data.weight_change_kg !== null ? `${data.weight_change_kg > 0 ? '+' : ''}${data.weight_change_kg} kg` : '—'} />
      </div>

      <section>
        <h3>Cumplimiento mensual</h3>
        {!data.has_configured_targets && <p className="meta-state">Sin meta configurada.</p>}
        {!hasCalories && <p className="empty-state">Aun no hay comidas registradas este mes.</p>}
        <div className="month-compliance">
          {data.days.map((day) => (
            <span
              key={day.date}
              className={day.compliance.status}
              title={`${day.date}: ${day.compliance.status}`}
            />
          ))}
        </div>
        <p className="legend">
          {data.compliance_days.complete} completos · {data.compliance_days.partial} parciales · {data.compliance_days.empty} vacíos
        </p>
      </section>

      <section>
        <h3>Progreso de peso</h3>
        {weightDays.length === 0 && <p className="meta-state">Aún no hay registros de peso este mes.</p>}
        {weightDays.length === 1 && latestWeight !== null && (
          <p className="meta-state">1 registro: {latestWeight} kg. Registra más días para ver tendencia.</p>
        )}
        {weightDays.length >= 2 && firstWeight !== null && latestWeight !== null && (
          <div className="weight-progress">
            <div><span>Inicio</span><strong>{firstWeight} kg</strong></div>
            <div><span>Actual</span><strong>{latestWeight} kg</strong></div>
            <div><span>Cambio</span><strong>{data.weight_change_kg !== null ? `${data.weight_change_kg > 0 ? '+' : ''}${data.weight_change_kg} kg` : '—'}</strong></div>
          </div>
        )}
      </section>

      {(hasCalories || hasWeight) && (
        <section>
          <h3>Tendencia mensual</h3>
          <ResponsiveContainer width="100%" height={260}>
            <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#edeeed" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#8a9088', fontSize: 10 }} axisLine={false} tickLine={false} interval={4} />
              <YAxis yAxisId="kcal" tick={{ fill: '#8a9088', fontSize: 10 }} axisLine={false} tickLine={false} />
              {hasWeight && <YAxis yAxisId="weight" orientation="right" tick={{ fill: '#8a9088', fontSize: 10 }} axisLine={false} tickLine={false} unit=" kg" />}
              {data.goal_kcal !== null && <ReferenceLine yAxisId="kcal" y={data.goal_kcal} stroke="#8a9088" strokeDasharray="4 3" />}
              <Tooltip contentStyle={{ background: '#fff', border: '1px solid #edeeed', borderRadius: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12, color: '#8a9088' }} />
              {hasCalories && <Bar yAxisId="kcal" dataKey="kcal" fill="#3dbb6e33" stroke="#3dbb6e" maxBarSize={12} />}
              {hasWeight && <Line yAxisId="weight" dataKey="weight_kg" stroke="#9b59b6" dot={{ fill: '#9b59b6', r: 3 }} connectNulls />}
            </ComposedChart>
          </ResponsiveContainer>
        </section>
      )}

      <style jsx>{`
        .month-root { display: flex; flex-direction: column; gap: 18px; }
        .summary-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
        section { display: flex; flex-direction: column; gap: 10px; border-radius: 22px; background: var(--color-surface-2); padding: 16px; }
        h3 { margin: 0; color: var(--color-text-secondary); font-size: 12px; text-transform: uppercase; letter-spacing: .08em; }
        .meta-state, .legend, .empty-state { margin: 0; color: var(--color-text-secondary); font-size: 12px; }
        .empty-state { border-radius: 16px; background: #fff; border: 1px solid var(--color-surface-3); padding: 12px; }
        .month-compliance { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; }
        .month-compliance span { display: block; aspect-ratio: 1; border-radius: 8px; }
        .empty { background: var(--color-surface); border: 1px solid var(--color-surface-3); }
        .partial { background: #fed7aa; }
        .complete { background: var(--color-primary); }
        .weight-progress { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
        .weight-progress div { display: flex; flex-direction: column; gap: 4px; border-radius: 16px; background: var(--color-surface); padding: 12px; }
        .weight-progress span { color: var(--color-text-secondary); font-size: 11px; }
        .weight-progress strong { font-size: 15px; }
      `}</style>
    </div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="summary">
      <span>{label}</span>
      <strong>{value}</strong>
      <style jsx>{`
        .summary { display: flex; flex-direction: column; gap: 4px; border-radius: 18px; background: var(--color-surface-2); padding: 12px; }
        span { color: var(--color-text-secondary); font-size: 11px; text-transform: uppercase; letter-spacing: .06em; }
        strong { font-size: 16px; }
      `}</style>
    </div>
  );
}
