'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';

const BarcodeScanner = dynamic(() => import('./BarcodeScanner'), { ssr: false });

interface OFFProduct {
  id: string;
  name: string;
  brand?: string;
  barcode: string;
  kcal_per_100g: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  serving_size_g?: number;
  confidence_level: number;
  has_missing_macros?: boolean;
}

export interface BarcodeFlowProps {
  onConfirm: (product: OFFProduct, amountG: number) => void;
}

export default function BarcodeFlow({ onConfirm }: BarcodeFlowProps) {
  const [showScanner, setShowScanner] = useState(false);
  const [loading, setLoading] = useState(false);
  const [product, setProduct] = useState<OFFProduct | null>(null);
  const [error, setError] = useState('');
  const [amount, setAmount] = useState('');
  const [overrides, setOverrides] = useState<Partial<OFFProduct>>({});
  const [showOverride, setShowOverride] = useState(false);

  async function handleDetected(barcode: string) {
    setShowScanner(false);
    setLoading(true);
    setError('');
    setProduct(null);
    try {
      const res = await fetch(`/api/off/${barcode}`);
      if (!res.ok) {
        const body = await res.json();
        setError(body.error ?? 'Producto no encontrado');
        return;
      }
      const data = await res.json();
      const nextProduct = data.product as OFFProduct;
      setProduct(nextProduct);
      if (nextProduct.serving_size_g) setAmount(String(nextProduct.serving_size_g));
    } catch {
      setError('Error de red al consultar Open Food Facts');
    } finally {
      setLoading(false);
    }
  }

  async function saveOverride() {
    if (!product) return;
    try {
      const res = await fetch(`/api/off/${product.barcode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(overrides),
      });
      if (res.ok) {
        const data = await res.json();
        setProduct(data.product);
        setShowOverride(false);
        setOverrides({});
      }
    } catch {
      // el producto local sigue siendo usable
    }
  }

  function handleConfirm() {
    if (!product || !amount) return;
    onConfirm({ ...product, ...overrides }, parseFloat(amount));
    setProduct(null);
    setAmount('');
    setOverrides({});
  }

  const effectiveProduct = product ? { ...product, ...overrides } : null;

  return (
    <section className="barcode-flow">
      <button className="scan-trigger" onClick={() => { setShowScanner(true); setError(''); setProduct(null); }}>
        <span>⌗</span>
        Escanear producto
      </button>

      {showScanner && <BarcodeScanner onDetected={handleDetected} onClose={() => setShowScanner(false)} />}

      {loading && <p className="state loading">Buscando en Open Food Facts…</p>}

      {error && !loading && (
        <div className="state error">
          <strong>Producto no encontrado</strong>
          <span>{error}</span>
          <button onClick={() => setShowScanner(true)}>Volver a escanear</button>
        </div>
      )}

      {effectiveProduct && !loading && (
        <div className="result-card">
          <div className="result-kicker">Resultado del escaneo</div>
          <div className="result-head">
            <div>
              <h3>{effectiveProduct.name}</h3>
              <p>{effectiveProduct.brand ?? 'Producto escaneado'} · {effectiveProduct.barcode}</p>
            </div>
            <ConfidenceBadge level={effectiveProduct.confidence_level} />
          </div>

          <div className="macro-row">
            <MacroCell label="Kcal" value={effectiveProduct.kcal_per_100g} unit="kcal" />
            <MacroCell label="Prot" value={effectiveProduct.protein_g} unit="g" />
            <MacroCell label="Carb" value={effectiveProduct.carbs_g} unit="g" />
            <MacroCell label="Grasa" value={effectiveProduct.fat_g} unit="g" />
          </div>

          {product?.has_missing_macros && (
            <div className="warning">
              Datos incompletos. Confirma el producto antes de agregarlo.
              <button onClick={() => setShowOverride((value) => !value)}>Corregir manualmente</button>
            </div>
          )}

          {showOverride && (
            <div className="override">
              {(['kcal_per_100g', 'protein_g', 'carbs_g', 'fat_g', 'fiber_g'] as const).map((key) => (
                <label key={key}>
                  <span>{LABELS[key]}</span>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    defaultValue={(effectiveProduct as unknown as Record<string, number>)[key]}
                    onChange={(event) => setOverrides((current) => ({ ...current, [key]: parseFloat(event.target.value) || 0 }))}
                  />
                </label>
              ))}
              <button onClick={saveOverride}>Guardar corrección</button>
            </div>
          )}

          <label className="amount-row">
            <span>Cantidad</span>
            <input
              type="number"
              min="1"
              step="1"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder={effectiveProduct.serving_size_g ? `Por defecto: ${effectiveProduct.serving_size_g} g` : 'ej. 100'}
            />
          </label>

          <button className="confirm" onClick={handleConfirm} disabled={!amount || parseFloat(amount) <= 0}>
            Añadir al diario
          </button>
        </div>
      )}

      <style jsx>{`
        .barcode-flow { display: flex; flex-direction: column; gap: 12px; }
        .scan-trigger { display: inline-flex; align-items: center; gap: 8px; width: fit-content; border: 1px solid #d9f1e2; border-radius: 9999px; background: var(--color-primary-light); color: var(--color-primary-dark); padding: 10px 14px; font-weight: 700; }
        .state { margin: 0; border-radius: 16px; padding: 12px; font-size: 13px; }
        .loading { background: var(--color-surface-2); color: var(--color-text-secondary); }
        .error { display: flex; flex-direction: column; gap: 4px; background: #fef2f2; color: #dc2626; }
        .error button, .warning button { width: fit-content; border: 0; background: transparent; color: inherit; font-weight: 600; text-decoration: underline; }
        .result-card { display: flex; flex-direction: column; gap: 14px; border-radius: 22px; background: var(--color-surface); border: 1px solid var(--color-surface-3); padding: 16px; box-shadow: 0 10px 24px rgba(22,41,32,.06); }
        .result-kicker { color: var(--color-text-secondary); font-size: 11px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; }
        .result-head { display: flex; justify-content: space-between; gap: 12px; }
        .result-head h3 { margin: 0 0 3px; font-size: 20px; line-height: 1.12; }
        .result-head p { margin: 0; color: var(--color-text-secondary); font-size: 12px; }
        .macro-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
        .warning { display: flex; flex-direction: column; gap: 5px; border-radius: 16px; background: #fff7ed; border: 1px solid #fed7aa; color: #c2410c; padding: 10px 12px; font-size: 12px; }
        .override { display: flex; flex-direction: column; gap: 8px; border-radius: 14px; background: var(--color-surface-2); padding: 12px; }
        .override label, .amount-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; color: var(--color-text-secondary); font-size: 13px; }
        .override input, .amount-row input { width: 104px; border: 1px solid var(--color-surface-3); border-radius: 12px; background: var(--color-surface); padding: 8px; color: var(--color-text-primary); }
        .override button { align-self: flex-end; border: 0; border-radius: 9999px; background: var(--color-nav-bg); color: #fff; padding: 8px 12px; }
        .confirm { width: 100%; border: 0; border-radius: 9999px; background: var(--color-primary); color: #fff; padding: 13px; font-weight: 800; box-shadow: 0 10px 22px rgba(61,187,110,.24); }
        .confirm:disabled { opacity: .5; }
      `}</style>
    </section>
  );
}

function MacroCell({ label, value, unit }: { label: string; value: number; unit: string }) {
  return (
    <div className="macro-cell">
      <span>{label}</span>
      <strong>{value.toFixed(1)}</strong>
      <small>{unit}</small>
      <style jsx>{`
        .macro-cell { display: flex; flex-direction: column; align-items: center; gap: 2px; border-radius: 16px; background: var(--color-surface-2); border: 1px solid var(--color-surface-3); padding: 10px 6px; }
        span, small { color: var(--color-text-secondary); font-size: 11px; }
        strong { font-size: 15px; }
      `}</style>
    </div>
  );
}

const CONFIDENCE_COLORS: Record<number, string> = {
  5: '#3dbb6e', 4: '#3dbb6e', 3: '#fbbf24', 2: '#f97316', 1: '#f87171',
};
const CONFIDENCE_LABELS: Record<number, string> = {
  5: 'Alta', 4: 'Buena', 3: 'Media', 2: 'Baja', 1: 'Muy baja',
};

function ConfidenceBadge({ level }: { level: number }) {
  const color = CONFIDENCE_COLORS[level] ?? '#8a9088';
  return (
    <span style={{ color, borderColor: `${color}55`, background: `${color}14` }}>
      {CONFIDENCE_LABELS[level] ?? '?'}
      <style jsx>{`
        span { height: fit-content; border: 1px solid; border-radius: 9999px; padding: 5px 8px; font-size: 11px; font-weight: 600; white-space: nowrap; }
      `}</style>
    </span>
  );
}

const LABELS: Record<string, string> = {
  kcal_per_100g: 'Calorías',
  protein_g: 'Proteínas',
  carbs_g: 'Carbos',
  fat_g: 'Grasas',
  fiber_g: 'Fibra',
};
