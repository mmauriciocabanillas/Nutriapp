'use client';

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer, Cell } from 'recharts';
import type { DRIEntry, WeekAnalytics } from '@/lib/analytics';

interface WeekChartProps {
  data: WeekAnalytics;
  dri?: DRIEntry[];
  view?: 'calories' | 'macros' | 'nutrients';
}

export default function WeekChart({ data, dri = [], view = 'calories' }: WeekChartProps) {
  const chartData = data.days.map((day) => ({
    label: day.label.charAt(0).toUpperCase() + day.label.slice(1),
    kcal: day.kcal ?? 0,
    goal: day.goal_kcal,
    hasData: day.has_data,
  }));
  const hasLoggedDays = data.total_logged_days > 0;

  return (
    <div className="week-root">
      <div className="summary-grid">
        <Summary label="Promedio" value={`${Math.round(data.avg_kcal)} kcal`} />
        <Summary label="Meta" value={data.goal_kcal !== null ? `${data.goal_kcal} kcal` : 'Sin meta'} />
        <Summary label="Días" value={`${data.total_logged_days}/7`} />
        <Summary label="Proteína" value={`${Math.round(data.avg_protein_g)} g`} />
      </div>

      {view === 'calories' && (
        <section>
          <h3>Calorías vs meta</h3>
          {!data.has_configured_targets && <p className="meta-state">Sin meta configurada.</p>}
          {!hasLoggedDays && <p className="empty-state">Aun no hay comidas registradas esta semana.</p>}
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#edeeed" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#8a9088', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#8a9088', fontSize: 11 }} axisLine={false} tickLine={false} />
              {data.goal_kcal !== null && <ReferenceLine y={data.goal_kcal} stroke="#8a9088" strokeDasharray="4 3" />}
              <Tooltip contentStyle={{ background: '#fff', border: '1px solid #edeeed', borderRadius: 12 }} />
              <Bar dataKey="kcal" radius={[6, 6, 0, 0]} maxBarSize={34}>
                {chartData.map((day, index) => (
                  <Cell key={index} fill={!day.hasData ? '#edeeed' : day.goal !== null && day.kcal > day.goal * 1.1 ? '#f5a623' : '#3dbb6e'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </section>
      )}

      {view === 'calories' && (
        <section>
          <h3>Cumplimiento semanal</h3>
          <div className="compliance-grid">
            {data.days.map((day) => (
              <div key={day.date} className={day.compliance.status}>
                <span>{day.label}</span>
                <strong>
                  {day.compliance.status === 'complete'
                    ? 'Completo'
                    : day.compliance.status === 'partial'
                      ? 'Parcial'
                      : 'Vacío'}
                </strong>
              </div>
            ))}
          </div>
          <p className="legend">
            {data.compliance_days.complete} completos · {data.compliance_days.partial} parciales · {data.compliance_days.empty} vacíos
          </p>
        </section>
      )}

      {view === 'macros' && (
        <section>
          <h3>Macros promedio</h3>
          {!hasLoggedDays && <p className="empty-state">Registra comidas para ver promedios de macros.</p>}
          <Macro label="Proteína" value={data.avg_protein_g} color="#9b59b6" />
          <Macro label="Carbos" value={data.avg_carbs_g} color="#e85555" />
          <Macro label="Grasas" value={data.avg_fat_g} color="#f5a623" />
          <Macro label="Fibra" value={data.avg_fiber_g} color="#3dbb6e" />
        </section>
      )}

      {view === 'nutrients' && (
        <section>
          <h3>Nutrientes</h3>
          {dri.length === 0 && <p className="empty-state">Sin nutrientes suficientes para comparar.</p>}
          <div className="dri-list">
            {dri.map((entry) => (
              <div key={entry.key}>
                <span>{entry.label}</span>
                <b>{entry.intake.toFixed(1)} / {entry.target} {entry.unit}</b>
                <i><em style={{ width: `${Math.min(entry.pct, 100)}%` }} /></i>
              </div>
            ))}
          </div>
        </section>
      )}

      <style jsx>{`
        .week-root { display: flex; flex-direction: column; gap: 18px; }
        .summary-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
        section { display: flex; flex-direction: column; gap: 10px; border-radius: 22px; background: var(--color-surface-2); padding: 16px; }
        h3 { margin: 0; color: var(--color-text-secondary); font-size: 12px; text-transform: uppercase; letter-spacing: .08em; }
        .meta-state, .legend, .empty-state { margin: 0; color: var(--color-text-secondary); font-size: 12px; }
        .empty-state { border-radius: 16px; background: #fff; border: 1px solid var(--color-surface-3); padding: 12px; }
        .compliance-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; }
        .compliance-grid div { display: flex; min-height: 58px; flex-direction: column; justify-content: center; gap: 4px; border-radius: 14px; padding: 8px 6px; text-align: center; }
        .compliance-grid span { color: var(--color-text-secondary); font-size: 11px; }
        .compliance-grid strong { font-size: 10px; }
        .empty { background: var(--color-surface); border: 1px solid var(--color-surface-3); }
        .partial { background: #fff7ed; }
        .complete { background: var(--color-primary-light); }
        .dri-list { display: flex; flex-direction: column; gap: 12px; }
        .dri-list div { display: grid; grid-template-columns: 1fr auto; gap: 6px; }
        .dri-list span { color: var(--color-text-secondary); font-size: 13px; }
        .dri-list b { font-size: 12px; }
        .dri-list i { grid-column: 1 / -1; height: 6px; overflow: hidden; border-radius: 9999px; background: var(--color-surface-3); }
        .dri-list em { display: block; height: 100%; border-radius: inherit; background: var(--color-primary); }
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

function Macro({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="macro">
      <span>{label}</span>
      <i><b style={{ width: `${Math.min((value / 400) * 100, 100)}%`, background: color }} /></i>
      <strong>{value.toFixed(1)} g</strong>
      <style jsx>{`
        .macro { display: grid; grid-template-columns: 72px 1fr 52px; gap: 10px; align-items: center; }
        span, strong { font-size: 12px; }
        span { color: var(--color-text-secondary); }
        i { height: 8px; overflow: hidden; border-radius: 9999px; background: var(--color-surface-3); }
        b { display: block; height: 100%; border-radius: inherit; }
      `}</style>
    </div>
  );
}
