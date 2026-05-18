'use client';

import { useState } from 'react';
import { endOfMonth, format, startOfMonth, subDays } from 'date-fns';

type ExportFormat = 'csv' | 'json';

const today = new Date();
const todayStr = format(today, 'yyyy-MM-dd');

const PRESETS = [
  { label: 'Últimos 7 días', from: format(subDays(today, 6), 'yyyy-MM-dd'), to: todayStr },
  { label: 'Últimos 30 días', from: format(subDays(today, 29), 'yyyy-MM-dd'), to: todayStr },
  { label: 'Este mes', from: format(startOfMonth(today), 'yyyy-MM-dd'), to: format(endOfMonth(today), 'yyyy-MM-dd') },
];

export default function ExportPanel() {
  const [from, setFrom] = useState(format(subDays(today, 29), 'yyyy-MM-dd'));
  const [to, setTo] = useState(todayStr);
  const [fmt, setFmt] = useState<ExportFormat>('json');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function applyPreset(preset: typeof PRESETS[0]) {
    setFrom(preset.from);
    setTo(preset.to);
  }

  async function handleExport() {
    if (!from || !to || from > to) {
      setError('Rango de fechas inválido');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const res = await fetch(`/api/export?from=${from}&to=${to}&format=${fmt}`);

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error ?? 'Error al generar la exportación');
        return;
      }

      const blob = await res.blob();
      const filename = res.headers.get('Content-Disposition')
        ?.match(/filename="(.+)"/)?.[1] ?? `export.${fmt}`;
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      link.click();
      URL.revokeObjectURL(link.href);
    } catch {
      setError('Error de red');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="export-panel">
      <h2 className="export-title">Exportar datos</h2>
      <p className="export-desc">
        Descarga tu diario en el rango de fechas elegido. Los datos incluyen
        todas las entradas, recetas y resúmenes diarios.
      </p>

      <div className="export-summary">
        <span>Rango</span>
        <strong>{from} → {to}</strong>
      </div>

      <div className="preset-row">
        {PRESETS.map((preset) => (
          <button key={preset.label} className="btn-preset" onClick={() => applyPreset(preset)}>
            {preset.label}
          </button>
        ))}
      </div>

      <div className="date-row">
        <label className="date-field">
          <span>Desde</span>
          <input type="date" value={from} max={to} onChange={(event) => setFrom(event.target.value)} />
        </label>
        <span className="date-sep">→</span>
        <label className="date-field">
          <span>Hasta</span>
          <input type="date" value={to} min={from} max={todayStr} onChange={(event) => setTo(event.target.value)} />
        </label>
      </div>

      <div className="format-row">
        <span className="format-label">Formato</span>
        <div className="format-options">
          {(['json', 'csv'] as ExportFormat[]).map((formatOption) => (
            <button
              key={formatOption}
              className={`btn-format ${fmt === formatOption ? 'active' : ''}`}
              onClick={() => setFmt(formatOption)}
            >
              {formatOption.toUpperCase()}
              <span className="format-hint">
                {formatOption === 'json' ? '— estructurado' : '— tabular / Excel'}
              </span>
            </button>
          ))}
        </div>
      </div>

      {error && <p className="export-error">{error}</p>}

      <button className="btn-export" onClick={handleExport} disabled={loading}>
        {loading ? (
          <><span className="spinner" /> Generando…</>
        ) : (
          <>⬇ Descargar {fmt.toUpperCase()}</>
        )}
      </button>

      <p className="export-privacy">
        La exportación incluye únicamente tus datos personales y se genera
        en el servidor de forma segura.
      </p>

      <style jsx>{`
        .export-panel {
          background: var(--color-surface-2);
          border: 1px solid var(--color-surface-3);
          border-radius: 20px;
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 18px;
          max-width: 480px;
          margin: 0 auto;
        }
        .export-title {
          margin: 0;
          color: var(--color-text-primary);
          font-size: 20px;
          font-weight: 700;
        }
        .export-desc {
          margin: 0;
          color: var(--color-text-secondary);
          font-size: 13px;
          line-height: 1.6;
        }
        .export-summary {
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-radius: 16px;
          background: var(--color-surface);
          padding: 12px;
          color: var(--color-text-secondary);
          font-size: 12px;
        }
        .export-summary strong {
          color: var(--color-text-primary);
          font-size: 13px;
        }
        .preset-row {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .btn-preset {
          border: 1px solid var(--color-surface-3);
          border-radius: 9999px;
          background: var(--color-surface);
          color: var(--color-text-secondary);
          padding: 6px 12px;
          font-size: 12px;
          cursor: pointer;
        }
        .btn-preset:hover {
          background: var(--color-primary-light);
          color: var(--color-primary-dark);
        }
        .date-row {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .date-field {
          display: flex;
          flex-direction: column;
          gap: 4px;
          color: var(--color-text-secondary);
          font-size: 12px;
        }
        .date-field input {
          border: 1px solid var(--color-surface-3);
          border-radius: 10px;
          background: var(--color-surface);
          padding: 7px 10px;
          color: var(--color-text-primary);
          font-size: 14px;
        }
        .date-sep {
          margin-top: 18px;
          color: var(--color-text-secondary);
          font-size: 18px;
        }
        .format-row {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .format-label {
          color: var(--color-text-secondary);
          font-size: 12px;
          font-weight: 600;
          letter-spacing: .04em;
          text-transform: uppercase;
        }
        .format-options {
          display: flex;
          gap: 8px;
        }
        .btn-format {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
          border: 1px solid var(--color-surface-3);
          border-radius: 14px;
          background: var(--color-surface);
          color: var(--color-text-secondary);
          padding: 10px 14px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
        }
        .btn-format.active {
          border-color: var(--color-primary);
          background: var(--color-primary-light);
          color: var(--color-primary-dark);
        }
        .format-hint {
          color: var(--color-text-secondary);
          font-size: 11px;
          font-weight: 400;
        }
        .export-error {
          margin: 0;
          color: #f87171;
          font-size: 13px;
        }
        .btn-export {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          border: 0;
          border-radius: 9999px;
          background: var(--color-primary);
          color: #fff;
          padding: 13px;
          font-size: 15px;
          font-weight: 700;
          cursor: pointer;
        }
        .btn-export:hover:not(:disabled) {
          background: var(--color-primary-dark);
        }
        .btn-export:disabled {
          opacity: .5;
          cursor: not-allowed;
        }
        .spinner {
          width: 16px;
          height: 16px;
          display: inline-block;
          border: 2px solid #00000040;
          border-top-color: #000;
          border-radius: 50%;
          animation: spin .7s linear infinite;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        .export-privacy {
          margin: 0;
          color: var(--color-text-secondary);
          font-size: 11px;
          text-align: center;
        }
      `}</style>
    </div>
  );
}
