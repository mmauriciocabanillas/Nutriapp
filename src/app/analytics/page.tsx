'use client';

import { useState, useEffect, useCallback } from 'react';
import { format, addWeeks, subWeeks, addMonths, subMonths } from 'date-fns';
import { es } from 'date-fns/locale';
import WeekChart from '@/components/analytics/WeekChart';
import MonthChart from '@/components/analytics/MonthChart';
import { BMICard } from '@/components/metrics/BMICard';
import { getProfile } from '@/db/queries/profile';
import type { WeekAnalytics, MonthAnalytics } from '@/lib/analytics';
import type { UserProfile } from '@/db/types';
import { buildDRIEntries, DEFAULT_DRI } from '@/lib/analytics';

type Tab = 'week' | 'month';

export default function AnalyticsPage() {
  const [tab, setTab] = useState<Tab>('week');
  const [refDate, setRefDate] = useState(new Date());
  const [weekData, setWeekData]   = useState<WeekAnalytics | null>(null);
  const [monthData, setMonthData] = useState<MonthAnalytics | null>(null);
  const [profile, setProfile]     = useState<UserProfile | null>(null);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    const dateStr = format(refDate, 'yyyy-MM-dd');
    try {
      if (tab === 'week') {
        const res = await fetch(`/api/analytics/week?date=${dateStr}`);
        if (!res.ok) throw new Error(await res.text());
        setWeekData(await res.json());
      } else {
        const res = await fetch(`/api/analytics/month?date=${dateStr}`);
        if (!res.ok) throw new Error(await res.text());
        setMonthData(await res.json());
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error al cargar datos');
    } finally {
      setLoading(false);
    }
  }, [tab, refDate]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    getProfile().then(setProfile).catch(() => setProfile(null));
  }, []);

  function prev() {
    setRefDate(d => tab === 'week' ? subWeeks(d, 1) : subMonths(d, 1));
  }

  function next() {
    const now = new Date();
    setRefDate(d => {
      const candidate = tab === 'week' ? addWeeks(d, 1) : addMonths(d, 1);
      return candidate > now ? now : candidate;
    });
  }

  const weekDRI = weekData
    ? buildDRIEntries(
        {
          total_calcium_mg: weekData.avg_calcium_mg,
          total_iron_mg: weekData.avg_iron_mg,
          total_potassium_mg: weekData.avg_potassium_mg,
          total_vitamin_d_mcg: weekData.avg_vitamin_d_mcg,
          total_fiber_g: weekData.avg_fiber_g,
          total_sodium_mg: 0,
        },
        {
          kcal: weekData.goal_kcal,
          protein_g: 0,
          carbs_g: 0,
          fat_g: 0,
          ...DEFAULT_DRI,
        }
      )
    : undefined;

  const periodLabel = tab === 'week'
    ? weekData
      ? `${format(new Date(weekData.week_start), 'd MMM', { locale: es })} – ${format(new Date(weekData.week_end), 'd MMM yyyy', { locale: es })}`
      : format(refDate, "'Semana del' d 'de' MMMM yyyy", { locale: es })
    : format(refDate, 'MMMM yyyy', { locale: es });

  return (
    <main className="analytics-page">
      <header>
        <p>Reportes</p>
        <h1>Análisis</h1>
      </header>

      <div className="tabs">
        {(['week', 'month'] as Tab[]).map((item) => (
          <button
            key={item}
            className={`tab ${tab === item ? 'active' : ''}`}
            onClick={() => setTab(item)}
          >
            {item === 'week' ? 'Semana' : 'Mes'}
          </button>
        ))}
      </div>

      <div className="period-nav">
        <button className="nav-arrow" onClick={prev} aria-label="Anterior">‹</button>
        <span className="period-label">{periodLabel}</span>
        <button className="nav-arrow" onClick={next} aria-label="Siguiente">›</button>
      </div>

      <div className="analytics-content">
        {loading && (
          <div className="analytics-loading">
            <span className="spinner" />
            <span>Cargando datos…</span>
          </div>
        )}
        {error && !loading && (
          <div className="analytics-error">
            <p>{error}</p>
            <button onClick={fetchData}>Reintentar</button>
          </div>
        )}
        {!loading && !error && tab === 'week' && weekData && (
          <WeekChart data={weekData} dri={weekDRI} />
        )}
        {!loading && !error && tab === 'month' && monthData && (
          <MonthChart data={monthData} />
        )}
      </div>

      {profile && (
        <BMICard weightKg={profile.weightKg} heightCm={profile.heightCm} />
      )}

      <style jsx>{`
        .analytics-page {
          min-height: 100%;
          padding: 1.25rem;
          display: flex;
          flex-direction: column;
          gap: 1rem;
          background: var(--color-surface);
          color: var(--color-text-primary);
        }
        header p {
          margin: 0 0 4px;
          color: var(--color-text-secondary);
          font-size: 11px;
          font-weight: 600;
          letter-spacing: .12em;
          text-transform: uppercase;
        }
        header h1 { margin: 0; font-size: 1.5rem; font-weight: 700; }
        .tabs {
          display: flex;
          background: var(--color-surface-2);
          border-radius: 9999px;
          padding: 4px;
          gap: 4px;
        }
        .tab {
          flex: 1;
          border: none;
          background: transparent;
          color: var(--color-text-secondary);
          font-size: 14px;
          font-weight: 600;
          padding: 10px;
          border-radius: 9999px;
        }
        .tab.active {
          background: var(--color-primary);
          color: #fff;
        }
        .period-nav {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }
        .nav-arrow {
          border: 1px solid var(--color-surface-3);
          background: var(--color-surface-2);
          color: var(--color-text-primary);
          font-size: 22px;
          border-radius: 9999px;
          padding: 4px 14px;
        }
        .period-label {
          flex: 1;
          text-align: center;
          text-transform: capitalize;
          font-size: 15px;
          font-weight: 600;
        }
        .analytics-content { min-height: 300px; }
        .analytics-loading,
        .analytics-error {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          padding: 48px 0;
          color: var(--color-text-secondary);
          font-size: 14px;
        }
        .analytics-error { color: #ef4444; }
        .analytics-error button {
          border: 0;
          border-radius: 9999px;
          background: var(--color-surface-2);
          color: var(--color-text-primary);
          padding: 8px 20px;
        }
        .spinner {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          border: 2px solid var(--color-surface-3);
          border-top-color: var(--color-primary);
          animation: spin .7s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </main>
  );
}
