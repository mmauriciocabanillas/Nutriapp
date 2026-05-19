'use client';

import { useState, useEffect, useCallback } from 'react';
import { format, addWeeks, subWeeks, addMonths, subMonths } from 'date-fns';
import { es } from 'date-fns/locale';
import WeekChart from '@/components/analytics/WeekChart';
import MonthChart from '@/components/analytics/MonthChart';
import { WeightLogPanel } from '@/components/analytics/WeightLogPanel';
import type { WeekAnalytics, MonthAnalytics } from '@/lib/analytics';
import { buildDRIEntries, DEFAULT_DRI } from '@/lib/analytics';
import { BMIChip } from '@/components/metrics/BMIChip';
import { getProfile } from '@/db/queries/profile';
import type { UserProfile } from '@/db/types';

type Period = 'week' | 'month';
type Report = 'calories' | 'macros' | 'nutrients';

export default function AnalyticsPage() {
  const [period, setPeriod] = useState<Period>('week');
  const [report, setReport] = useState<Report>('calories');
  const [refDate, setRefDate] = useState(new Date());
  const [weekData, setWeekData] = useState<WeekAnalytics | null>(null);
  const [monthData, setMonthData] = useState<MonthAnalytics | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/analytics/${period}?date=${format(refDate, 'yyyy-MM-dd')}`);
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      if (period === 'week') setWeekData(data);
      else setMonthData(data);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Error al cargar datos');
    } finally {
      setLoading(false);
    }
  }, [period, refDate]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => {
    getProfile().then(setProfile).catch(() => setProfile(null));
  }, []);
  useEffect(() => {
    if (period === 'month' && report !== 'calories') setReport('calories');
  }, [period, report]);

  const dri = weekData
    ? buildDRIEntries(
        {
          total_calcium_mg: weekData.avg_calcium_mg,
          total_iron_mg: weekData.avg_iron_mg,
          total_potassium_mg: weekData.avg_potassium_mg,
          total_vitamin_d_mcg: weekData.avg_vitamin_d_mcg,
          total_fiber_g: weekData.avg_fiber_g,
          total_sodium_mg: 0,
        },
        { kcal: weekData.goal_kcal ?? 0, protein_g: 0, carbs_g: 0, fat_g: 0, ...DEFAULT_DRI }
      )
    : [];

  const periodLabel = period === 'week'
    ? weekData
      ? `${format(new Date(weekData.week_start), 'd MMM', { locale: es })} – ${format(new Date(weekData.week_end), 'd MMM yyyy', { locale: es })}`
      : format(refDate, "'Semana del' d 'de' MMMM yyyy", { locale: es })
    : format(refDate, 'MMMM yyyy', { locale: es });
  const monthWeightLogs = monthData?.days.filter((day) => day.weight_kg !== null) ?? [];
  const latestMonthWeight = monthWeightLogs[monthWeightLogs.length - 1]?.weight_kg ?? null;

  return (
    <main className="analytics-page">
      <header><p>Reportes</p><h1>Análisis</h1></header>
      {profile && <BMIChip weightKg={profile.weightKg} heightCm={profile.heightCm} />}
      <div className="pill-tabs">
        <button className={period === 'week' ? 'active' : ''} onClick={() => setPeriod('week')}>Semana</button>
        <button className={period === 'month' ? 'active' : ''} onClick={() => setPeriod('month')}>Mes</button>
      </div>
      <div className="period-nav">
        <button onClick={() => setRefDate((date) => period === 'week' ? subWeeks(date, 1) : subMonths(date, 1))}>‹</button>
        <span>{periodLabel}</span>
        <button onClick={() => setRefDate((date) => {
          const candidate = period === 'week' ? addWeeks(date, 1) : addMonths(date, 1);
          return candidate > new Date() ? new Date() : candidate;
        })}>›</button>
      </div>
      {period === 'week' && (
        <div className="pill-tabs">
          {(['calories', 'macros', 'nutrients'] as Report[]).map((item) => (
            <button key={item} className={report === item ? 'active' : ''} onClick={() => setReport(item)}>
              {item === 'calories' ? 'Calorías' : item === 'macros' ? 'Macros' : 'Nutrientes'}
            </button>
          ))}
        </div>
      )}
      {loading && <p className="state">Cargando datos…</p>}
      {error && !loading && <p className="state error">{error}</p>}
      {!loading && !error && period === 'week' && weekData && <WeekChart data={weekData} dri={dri} view={report} />}
      {!loading && !error && period === 'month' && monthData && (
        <>
          <WeightLogPanel
            onSaved={fetchData}
            history={{
              count: monthWeightLogs.length,
              latestWeightKg: latestMonthWeight,
              changeKg: monthData.weight_change_kg,
            }}
          />
          <MonthChart data={monthData} />
        </>
      )}
      <style jsx>{`
        .analytics-page { min-height: 100%; padding: 20px; display: flex; flex-direction: column; gap: 16px; color: var(--color-text-primary); background: var(--color-surface); }
        header p { margin: 0 0 4px; color: var(--color-text-secondary); font-size: 12px; text-transform: uppercase; letter-spacing: .08em; }
        header h1 { margin: 0; font-size: 26px; }
        .pill-tabs { display: flex; gap: 6px; border-radius: 9999px; background: var(--color-surface-2); padding: 4px; border: 1px solid var(--color-surface-3); }
        .pill-tabs button { flex: 1; border: 0; border-radius: 9999px; background: transparent; color: var(--color-text-secondary); padding: 10px; font-size: 13px; font-weight: 700; }
        .pill-tabs .active { background: var(--color-primary); color: #fff; box-shadow: 0 8px 20px rgba(61,187,110,.24); }
        .period-nav { display: flex; align-items: center; gap: 10px; }
        .period-nav button { border: 0; border-radius: 9999px; background: var(--color-surface-2); padding: 6px 14px; font-size: 20px; }
        .period-nav span { flex: 1; text-align: center; font-weight: 600; text-transform: capitalize; }
        .state { margin: 0; border-radius: 16px; background: var(--color-surface-2); padding: 16px; color: var(--color-text-secondary); }
        .state.error { background: #fef2f2; color: #dc2626; }
      `}</style>
    </main>
  );
}
