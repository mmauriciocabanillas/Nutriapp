'use client';

import { useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  PRODUCT_CATEGORIES,
  PRODUCT_CATEGORY_LABELS,
  type ProductCategory,
} from '@/lib/off/categories';

const BarcodeScanner = dynamic(() => import('./BarcodeScanner'), { ssr: false });

type OFFQualityStatus = 'COMPLETE' | 'PARTIAL' | 'LOW' | 'NOT_FOUND';
type NutritionBasis = 'PER_100G' | 'PER_100ML' | 'PER_SERVING' | 'PER_CONTAINER';
type ConsumeMode = 'amount' | 'serving' | 'container';
type NutrientField = 'kcal' | 'kj' | 'protein_g' | 'carbs_g' | 'fat_g' | 'sugar_g' | 'fiber_g' | 'sodium_mg' | 'salt_g' | 'saturated_fat_g' | 'trans_fat_g';

interface OFFProduct {
  id: string;
  name: string;
  brand?: string;
  barcode: string;
  kcal_per_100g: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  fiber_g: number | null;
  nutrition_basis?: NutritionBasis | '100g' | '100ml' | 'serving';
  product_category?: ProductCategory;
  serving_size_g?: number;
  serving_size_ml?: number;
  container_size_g?: number;
  container_size_ml?: number;
  servings_per_container?: number;
  confidence_level: number;
  quality_status?: OFFQualityStatus;
  quality_label?: string;
  missing_nutrients?: string[];
  derived_nutrients?: string[];
  warnings?: string[];
  allow_add?: boolean;
  has_missing_macros?: boolean;
}

interface ConfirmedOFFProduct {
  id: string;
  name: string;
  barcode: string;
  kcal_per_100g: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  consumption_label?: string;
}

interface ManualForm {
  name: string;
  brand: string;
  country_code: string;
  product_category: ProductCategory;
  nutrition_basis: NutritionBasis;
  kcal: string;
  kj: string;
  protein_g: string;
  carbs_g: string;
  fat_g: string;
  sugar_g: string;
  fiber_g: string;
  sodium_mg: string;
  salt_g: string;
  saturated_fat_g: string;
  trans_fat_g: string;
  serving_size_raw: string;
  serving_size_g: string;
  serving_size_ml: string;
  container_size_g: string;
  container_size_ml: string;
  servings_per_container: string;
}

const EMPTY_FORM: ManualForm = {
  name: '',
  brand: '',
  country_code: 'PE',
  product_category: 'OTHER',
  nutrition_basis: 'PER_100G',
  kcal: '',
  kj: '',
  protein_g: '',
  carbs_g: '',
  fat_g: '',
  sugar_g: '',
  fiber_g: '',
  sodium_mg: '',
  salt_g: '',
  saturated_fat_g: '',
  trans_fat_g: '',
  serving_size_raw: '',
  serving_size_g: '',
  serving_size_ml: '',
  container_size_g: '',
  container_size_ml: '',
  servings_per_container: '',
};

export interface BarcodeFlowProps {
  onConfirm: (product: ConfirmedOFFProduct, amountG: number) => void;
}

export default function BarcodeFlow({ onConfirm }: BarcodeFlowProps) {
  const [showScanner, setShowScanner] = useState(false);
  const [loading, setLoading] = useState(false);
  const [savingManual, setSavingManual] = useState(false);
  const [product, setProduct] = useState<OFFProduct | null>(null);
  const [scannedBarcode, setScannedBarcode] = useState('');
  const [error, setError] = useState('');
  const [manualError, setManualError] = useState('');
  const [amount, setAmount] = useState('');
  const [consumeMode, setConsumeMode] = useState<ConsumeMode>('amount');
  const [showManual, setShowManual] = useState(false);
  const [manualForm, setManualForm] = useState<ManualForm>(EMPTY_FORM);
  const activeLookupRef = useRef<string | null>(null);

  function startNewScan() {
    activeLookupRef.current = null;
    setShowScanner(true);
    setError('');
    setManualError('');
    setProduct(null);
    setShowManual(false);
  }

  async function handleDetected(barcode: string) {
    const cleanBarcode = barcode.replace(/\D/g, '');
    if (!cleanBarcode || activeLookupRef.current === cleanBarcode || product?.barcode === cleanBarcode) {
      setShowScanner(false);
      return;
    }
    activeLookupRef.current = cleanBarcode;
    setScannedBarcode(cleanBarcode);
    setShowScanner(false);
    setLoading(true);
    setError('');
    setManualError('');
    setProduct(null);
    setShowManual(false);
    try {
      const res = await fetch(`/api/off/${cleanBarcode}?country=PE`);
      if (!res.ok) {
        const body = await res.json();
        setError(body.error ?? 'Producto no encontrado');
        setManualForm({ ...EMPTY_FORM });
        return;
      }
      const data = await res.json();
      const nextProduct = data.product as OFFProduct;
      setProduct(nextProduct);
      setManualForm(formFromProduct(nextProduct));
      const nextBasis = normalizeBasis(nextProduct.nutrition_basis);
      if (nextBasis === 'PER_SERVING') {
        setConsumeMode('serving');
        setAmount('1');
      } else if (nextBasis === 'PER_CONTAINER') {
        setConsumeMode('container');
        setAmount('1');
      } else if (nextProduct.serving_size_g || nextProduct.serving_size_ml) {
        setConsumeMode('amount');
        setAmount(String(nextProduct.serving_size_g ?? nextProduct.serving_size_ml));
      }
    } catch {
      setError('Error de red al consultar Open Food Facts');
    } finally {
      activeLookupRef.current = null;
      setLoading(false);
    }
  }

  function updateManual<K extends keyof ManualForm>(key: K, value: ManualForm[K]) {
    setManualForm((current) => {
      const next = { ...current, [key]: value };
      if (key === 'product_category' && current.nutrition_basis === 'PER_100G') {
        next.nutrition_basis = suggestedBasisForCategory(value as ProductCategory);
      }
      return next;
    });
  }

  async function saveManualProduct() {
    const barcode = product?.barcode ?? scannedBarcode;
    if (!barcode) {
      setManualError('Escanea un codigo antes de guardar');
      return;
    }
    setSavingManual(true);
    setManualError('');
    try {
      const res = await fetch(`/api/off/${barcode}?country=${manualForm.country_code || 'PE'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(toManualPayload(manualForm)),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Error guardando producto');
      const nextProduct = data.product as OFFProduct;
      setProduct(nextProduct);
      setScannedBarcode(nextProduct.barcode);
      setManualForm(formFromProduct(nextProduct, manualForm));
      setShowManual(false);
      setError('');
      if (!amount) setAmount(defaultAmountForProduct(nextProduct));
    } catch (err) {
      setManualError(err instanceof Error ? err.message : 'Error guardando producto');
    } finally {
      setSavingManual(false);
    }
  }

  function handleConfirm() {
    if (!product || !amount || product.allow_add === false) return;
    if (product.product_category === 'ALCOHOLIC_BEVERAGE') return;
    const equivalentAmount = getEquivalentAmount(product, Number(amount), consumeMode);
    if (!equivalentAmount || equivalentAmount <= 0) return;
    onConfirm({
      id: product.id,
      name: product.name,
      barcode: product.barcode,
      kcal_per_100g: product.kcal_per_100g ?? 0,
      protein_g: product.protein_g ?? 0,
      carbs_g: product.carbs_g ?? 0,
      fat_g: product.fat_g ?? 0,
      fiber_g: product.fiber_g ?? 0,
      consumption_label: consumptionLabel(product, Number(amount), consumeMode),
    }, equivalentAmount);
    setProduct(null);
    setAmount('');
    setShowManual(false);
  }

  const canAdd = product?.allow_add !== false;
  const isAlcohol = product?.product_category === 'ALCOHOLIC_BEVERAGE';
  const canConfirm = canAdd && !isAlcohol;
  const showWarning = product && (product.has_missing_macros || product.derived_nutrients?.length || product.allow_add === false || isAlcohol);

  return (
    <section className="barcode-flow">
      <button className="scan-trigger" onClick={startNewScan}>
        <span>+</span>
        {product ? 'Escanear otro producto' : 'Escanear producto'}
      </button>

      {showScanner && <BarcodeScanner onDetected={handleDetected} onClose={() => setShowScanner(false)} />}

      {loading && <p className="state loading">Buscando en Open Food Facts...</p>}

      {error && !loading && !product && (
        <div className="state error">
          <strong>Producto no encontrado</strong>
          <span>{error}</span>
          <div className="inline-actions">
            <button onClick={() => setShowScanner(true)}>Volver a escanear</button>
            <button onClick={() => setShowManual(true)}>Agregar desde etiqueta</button>
          </div>
        </div>
      )}

      {product && !loading && (
        <div className="result-card">
          <div className="result-kicker">Resultado del escaneo</div>
          <div className="result-head">
            <div>
              <h3>{product.name}</h3>
              <p>{product.brand ?? 'Producto escaneado'} - {PRODUCT_CATEGORY_LABELS[product.product_category ?? 'OTHER']} - {basisLabel(product)} - {product.barcode}</p>
            </div>
            <ConfidenceBadge level={product.confidence_level} label={product.quality_label} />
          </div>

          <div className="macro-row">
            <MacroCell label="Kcal" value={product.kcal_per_100g} unit="kcal" />
            <MacroCell label="Prot" value={product.protein_g} unit="g" />
            <MacroCell label="Carb" value={product.carbs_g} unit="g" />
            <MacroCell label="Grasa" value={product.fat_g} unit="g" />
          </div>

          {showWarning && (
            <div className={product.allow_add === false ? 'warning warning--low' : 'warning'}>
              <strong>{product.quality_label ?? 'Datos parciales'}</strong>
              {product.missing_nutrients?.length ? <span>Faltan: {product.missing_nutrients.join(', ')}.</span> : null}
              {product.derived_nutrients?.length ? <span>Derivado: {product.derived_nutrients.join(', ')}.</span> : null}
              {isAlcohol ? <span>Alcohol no soportado completamente en esta fase.</span> : null}
            </div>
          )}

          <div className="inline-actions">
            {product.quality_status === 'COMPLETE' ? (
              <button className="text-action" onClick={() => setShowManual((value) => !value)}>Corregir etiqueta</button>
            ) : (
              <button className="text-action" onClick={() => setShowManual((value) => !value)}>Completar datos</button>
            )}
          </div>

          <div className="amount-panel">
            <label>
              <span>Registrar como</span>
              <select value={consumeMode} onChange={(event) => setConsumeMode(event.target.value as ConsumeMode)}>
                {(normalizeBasis(product.nutrition_basis) === 'PER_SERVING') && <option value="serving">Porciones</option>}
                {(normalizeBasis(product.nutrition_basis) === 'PER_CONTAINER') && <option value="container">Envases</option>}
                <option value="amount">Cantidad {amountUnit(product)}</option>
              </select>
            </label>
            <label>
              <span>{amountInputLabel(product, consumeMode)}</span>
              <input
                type="number"
                min="0.1"
                step="0.1"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder={amountPlaceholder(product, consumeMode)}
              />
            </label>
          </div>

          <button className="confirm" onClick={handleConfirm} disabled={!canConfirm || !amount || parseFloat(amount) <= 0}>
            {isAlcohol ? 'Alcohol no soportado' : canAdd ? 'Anadir al diario' : 'Completa los datos primero'}
          </button>
        </div>
      )}

      {showManual && (
        <ManualLabelForm
          form={manualForm}
          saving={savingManual}
          error={manualError}
          mode={product ? 'edit' : 'create'}
          onChange={updateManual}
          onCancel={() => setShowManual(false)}
          onSave={saveManualProduct}
        />
      )}

      <style jsx>{`
        .barcode-flow { display: flex; flex-direction: column; gap: 12px; }
        .scan-trigger { display: inline-flex; align-items: center; gap: 8px; width: fit-content; border: 1px solid #d9f1e2; border-radius: 9999px; background: var(--color-primary-light); color: var(--color-primary-dark); padding: 10px 14px; font-weight: 700; }
        .state { margin: 0; border-radius: 16px; padding: 12px; font-size: 13px; }
        .loading { background: var(--color-surface-2); color: var(--color-text-secondary); }
        .error { display: flex; flex-direction: column; gap: 8px; background: #fef2f2; color: #dc2626; }
        .error button, .text-action { width: fit-content; border: 0; background: transparent; color: inherit; font-weight: 700; text-decoration: underline; }
        .result-card { display: flex; flex-direction: column; gap: 14px; border-radius: 22px; background: var(--color-surface); border: 1px solid var(--color-surface-3); padding: 16px; box-shadow: 0 10px 24px rgba(22,41,32,.06); }
        .result-kicker { color: var(--color-text-secondary); font-size: 11px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; }
        .result-head { display: flex; justify-content: space-between; gap: 12px; }
        .result-head h3 { margin: 0 0 3px; font-size: 20px; line-height: 1.12; }
        .result-head p { margin: 0; color: var(--color-text-secondary); font-size: 12px; }
        .macro-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
        .warning { display: flex; flex-direction: column; gap: 5px; border-radius: 16px; background: #fff7ed; border: 1px solid #fed7aa; color: #c2410c; padding: 10px 12px; font-size: 12px; }
        .warning--low { background: #fef2f2; border-color: #fecaca; color: #b91c1c; }
        .amount-panel { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .amount-panel label { display: flex; flex-direction: column; gap: 5px; color: var(--color-text-secondary); font-size: 12px; font-weight: 700; }
        .amount-panel input, .amount-panel select { width: 100%; border: 1px solid var(--color-surface-3); border-radius: 12px; background: var(--color-surface); padding: 8px; color: var(--color-text-primary); }
        .confirm { width: 100%; border: 0; border-radius: 9999px; background: var(--color-primary); color: #fff; padding: 13px; font-weight: 800; box-shadow: 0 10px 22px rgba(61,187,110,.24); }
        .confirm:disabled { opacity: .5; }
        .inline-actions { display: flex; flex-wrap: wrap; gap: 10px; }
      `}</style>
    </section>
  );
}

function ManualLabelForm({
  form,
  saving,
  error,
  mode,
  onChange,
  onCancel,
  onSave,
}: {
  form: ManualForm;
  saving: boolean;
  error: string;
  mode: 'create' | 'edit';
  onChange: <K extends keyof ManualForm>(key: K, value: ManualForm[K]) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const servingMode = form.nutrition_basis === 'PER_SERVING';
  const categoryConfig = getCategoryFormConfig(form.product_category);
  const primaryFields = getPrimaryFields(form.product_category);
  const secondaryFields = COMMON_NUTRIENT_FIELDS.filter((field) => !primaryFields.includes(field));

  return (
    <div className="manual-card">
      <div>
        <p className="manual-kicker">{mode === 'create' ? 'Agregar desde etiqueta' : 'Datos de etiqueta'}</p>
        <h3>Tabla nutricional</h3>
      </div>

      <div className="field-grid">
        <Field label="Producto" value={form.name} onChange={(value) => onChange('name', value)} />
        <Field label="Marca" value={form.brand} onChange={(value) => onChange('brand', value)} />
        <label>
          <span>Pais</span>
          <select value={form.country_code} onChange={(event) => onChange('country_code', event.target.value)}>
            <option value="PE">PE</option>
            <option value="CL">CL</option>
            <option value="OTRO">Otro</option>
          </select>
        </label>
        <label>
          <span>Categoria</span>
          <select value={form.product_category} onChange={(event) => onChange('product_category', event.target.value as ProductCategory)}>
            {PRODUCT_CATEGORIES.map((category) => (
              <option key={category} value={category}>{PRODUCT_CATEGORY_LABELS[category]}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Base</span>
          <select value={form.nutrition_basis} onChange={(event) => onChange('nutrition_basis', event.target.value as NutritionBasis)}>
            <option value="PER_100G">Por 100 g</option>
            <option value="PER_100ML">Por 100 ml</option>
            <option value="PER_SERVING">Por porcion</option>
            <option value="PER_CONTAINER">Por envase</option>
          </select>
        </label>
      </div>

      <p className="category-hint">{categoryConfig.hint}</p>
      {form.product_category === 'ALCOHOLIC_BEVERAGE' && (
        <p className="manual-warning">Alcohol no soportado completamente: puedes guardar la etiqueta, pero no se habilita registro directo.</p>
      )}

      {servingMode && (
        <div className="field-grid">
          <Field label="Porcion texto" value={form.serving_size_raw} onChange={(value) => onChange('serving_size_raw', value)} placeholder={categoryConfig.servingPlaceholder} />
          {categoryConfig.unit !== 'ml' && <Field label="Porcion g" type="number" value={form.serving_size_g} onChange={(value) => onChange('serving_size_g', value)} />}
          {categoryConfig.unit !== 'g' && <Field label="Porcion ml" type="number" value={form.serving_size_ml} onChange={(value) => onChange('serving_size_ml', value)} />}
        </div>
      )}
      {form.nutrition_basis === 'PER_CONTAINER' && (
        <div className="field-grid">
          {categoryConfig.unit !== 'ml' && <Field label="Envase g" type="number" value={form.container_size_g} onChange={(value) => onChange('container_size_g', value)} />}
          {categoryConfig.unit !== 'g' && <Field label="Envase ml" type="number" value={form.container_size_ml} onChange={(value) => onChange('container_size_ml', value)} />}
          <Field label="Porciones/envase" type="number" value={form.servings_per_container} onChange={(value) => onChange('servings_per_container', value)} />
        </div>
      )}

      <div className="field-section">
        <p className="section-label">Campos principales</p>
        <div className="field-grid">
          {primaryFields.map((field) => (
            <NutrientInput key={field} field={field} form={form} basis={form.nutrition_basis} onChange={onChange} />
          ))}
        </div>
      </div>

      <details>
        <summary>Campos opcionales</summary>
      <div className="field-grid">
          {secondaryFields.map((field) => (
            <NutrientInput key={field} field={field} form={form} basis={form.nutrition_basis} onChange={onChange} />
          ))}
      </div>
      </details>

      {error && <p className="manual-error">{error}</p>}

      <div className="manual-actions">
        <button className="manual-secondary" onClick={onCancel} disabled={saving}>Cancelar</button>
        <button className="manual-primary" onClick={onSave} disabled={saving}>
          {saving ? 'Guardando...' : 'Guardar producto'}
        </button>
      </div>

      <style jsx>{`
        .manual-card { display: flex; flex-direction: column; gap: 12px; border-radius: 22px; background: var(--color-surface); border: 1px solid var(--color-surface-3); padding: 16px; box-shadow: 0 10px 24px rgba(22,41,32,.06); }
        .manual-kicker { margin: 0 0 4px; color: var(--color-text-secondary); font-size: 11px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
        h3 { margin: 0; font-size: 18px; }
        .category-hint, .section-label { margin: 0; color: var(--color-text-secondary); font-size: 12px; line-height: 1.35; }
        .section-label { font-weight: 800; text-transform: uppercase; letter-spacing: .06em; }
        .field-section { display: flex; flex-direction: column; gap: 8px; }
        .manual-warning { margin: 0; border-radius: 14px; background: #fff7ed; border: 1px solid #fed7aa; color: #c2410c; padding: 10px 12px; font-size: 12px; }
        details { border-radius: 16px; border: 1px solid var(--color-surface-3); padding: 10px; background: var(--color-surface-2); }
        summary { cursor: pointer; color: var(--color-text-primary); font-size: 12px; font-weight: 800; margin-bottom: 10px; }
        .field-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        label { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
        span { color: var(--color-text-secondary); font-size: 11px; font-weight: 700; }
        input, select { width: 100%; min-width: 0; border: 1px solid var(--color-surface-3); border-radius: 12px; background: var(--color-surface-2); padding: 9px 10px; color: var(--color-text-primary); outline: none; }
        input:focus, select:focus { border-color: var(--color-primary); background: var(--color-surface); }
        .manual-error { margin: 0; border-radius: 14px; background: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; padding: 10px 12px; font-size: 12px; }
        .manual-actions { display: flex; gap: 10px; }
        .manual-primary, .manual-secondary { flex: 1; border: 0; border-radius: 9999px; padding: 12px; font-weight: 800; }
        .manual-primary { background: var(--color-primary); color: #fff; }
        .manual-secondary { background: var(--color-primary-light); color: var(--color-primary-dark); }
        button:disabled { opacity: .55; }
      `}</style>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <label>
      <span>{label}</span>
      <input type={type} min={type === 'number' ? '0' : undefined} step={type === 'number' ? '0.1' : undefined} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
      <style jsx>{`
        label { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
        span { color: var(--color-text-secondary); font-size: 11px; font-weight: 700; }
        input { width: 100%; min-width: 0; border: 1px solid var(--color-surface-3); border-radius: 12px; background: var(--color-surface-2); padding: 9px 10px; color: var(--color-text-primary); outline: none; }
        input:focus { border-color: var(--color-primary); background: var(--color-surface); }
      `}</style>
    </label>
  );
}

const COMMON_NUTRIENT_FIELDS: NutrientField[] = [
  'kcal',
  'kj',
  'protein_g',
  'carbs_g',
  'fat_g',
  'sugar_g',
  'fiber_g',
  'sodium_mg',
  'salt_g',
  'saturated_fat_g',
  'trans_fat_g',
];

const BASIC_NUTRIENT_FIELDS: NutrientField[] = ['kcal', 'protein_g', 'carbs_g', 'fat_g'];

const CATEGORY_PRIMARY_FIELDS: Partial<Record<ProductCategory, NutrientField[]>> = {
  BEVERAGE: ['kcal', 'carbs_g', 'sugar_g', 'sodium_mg'],
  DAIRY: ['kcal', 'protein_g', 'carbs_g', 'fat_g', 'sugar_g', 'sodium_mg'],
  SNACK_SWEET: ['kcal', 'carbs_g', 'sugar_g', 'fat_g', 'saturated_fat_g', 'sodium_mg'],
  CEREAL_BAKERY: ['kcal', 'carbs_g', 'protein_g', 'fat_g', 'fiber_g', 'sodium_mg'],
  CANNED_PRESERVED: ['kcal', 'protein_g', 'fat_g', 'carbs_g', 'sodium_mg'],
  PROCESSED_MEAT: ['kcal', 'protein_g', 'fat_g', 'saturated_fat_g', 'sodium_mg'],
  SAUCE_SPREAD: ['kcal', 'fat_g', 'carbs_g', 'sugar_g', 'sodium_mg'],
  FROZEN_READY_MEAL: ['kcal', 'protein_g', 'carbs_g', 'fat_g', 'sodium_mg'],
  SUPPLEMENT: ['kcal', 'protein_g', 'carbs_g', 'fat_g'],
  ALCOHOLIC_BEVERAGE: ['kcal', 'carbs_g', 'sugar_g'],
};

const NUTRIENT_LABELS: Record<NutrientField, string> = {
  kcal: 'Kcal',
  kj: 'kJ',
  protein_g: 'Proteina g',
  carbs_g: 'Carbos g',
  fat_g: 'Grasa g',
  sugar_g: 'Azucar g',
  fiber_g: 'Fibra g',
  sodium_mg: 'Sodio mg',
  salt_g: 'Sal g',
  saturated_fat_g: 'Sat. g',
  trans_fat_g: 'Trans g',
};

function getPrimaryFields(category: ProductCategory) {
  return [...new Set([...(CATEGORY_PRIMARY_FIELDS[category] ?? BASIC_NUTRIENT_FIELDS), ...BASIC_NUTRIENT_FIELDS])];
}

function suggestedBasisForCategory(category: ProductCategory): NutritionBasis {
  if (category === 'BEVERAGE' || category === 'ALCOHOLIC_BEVERAGE') return 'PER_100ML';
  return 'PER_100G';
}

function getCategoryFormConfig(category: ProductCategory) {
  if (category === 'BEVERAGE') {
    return { unit: 'ml' as const, servingPlaceholder: 'ej. 300 ml', hint: 'Bebidas: prioriza ml, kcal, carbohidratos, azucar y sodio.' };
  }
  if (category === 'DAIRY') {
    return { unit: 'mixed' as const, servingPlaceholder: 'ej. 200 ml o 30 g', hint: 'Lacteos: revisa proteina, carbohidratos, grasa, azucar y sodio.' };
  }
  if (category === 'SUPPLEMENT') {
    return { unit: 'mixed' as const, servingPlaceholder: 'ej. 1 scoop 30 g', hint: 'Suplementos: revisa etiqueta; se permite proteina alta sin bloquear.' };
  }
  if (category === 'ALCOHOLIC_BEVERAGE') {
    return { unit: 'ml' as const, servingPlaceholder: 'ej. 355 ml', hint: 'Alcohol: categoria creada, pero el registro no esta soportado completamente.' };
  }
  return { unit: 'g' as const, servingPlaceholder: 'ej. 30 g', hint: 'Productos solidos: prioriza gramos y los campos principales de la categoria.' };
}

function nutrientPlaceholder(field: NutrientField, basis: NutritionBasis) {
  const base = basis === 'PER_100ML'
    ? 'por 100 ml'
    : basis === 'PER_SERVING'
      ? 'por porcion'
      : basis === 'PER_CONTAINER'
        ? 'por envase'
        : 'por 100 g';
  return `${NUTRIENT_LABELS[field]} ${base}`;
}

function NutrientInput({
  field,
  form,
  basis,
  onChange,
}: {
  field: NutrientField;
  form: ManualForm;
  basis: NutritionBasis;
  onChange: <K extends keyof ManualForm>(key: K, value: ManualForm[K]) => void;
}) {
  return (
    <Field
      label={NUTRIENT_LABELS[field]}
      type="number"
      value={form[field]}
      placeholder={nutrientPlaceholder(field, basis)}
      onChange={(value) => onChange(field, value)}
    />
  );
}

function formFromProduct(product: OFFProduct, fallback: ManualForm = EMPTY_FORM): ManualForm {
  return {
    ...fallback,
    name: product.name ?? fallback.name,
    brand: product.brand ?? fallback.brand,
    product_category: product.product_category ?? fallback.product_category,
    kcal: valueToInput(product.kcal_per_100g),
    protein_g: valueToInput(product.protein_g),
    carbs_g: valueToInput(product.carbs_g),
    fat_g: valueToInput(product.fat_g),
    fiber_g: valueToInput(product.fiber_g),
    serving_size_g: valueToInput(product.serving_size_g),
    serving_size_ml: valueToInput(product.serving_size_ml),
    container_size_g: valueToInput(product.container_size_g),
    container_size_ml: valueToInput(product.container_size_ml),
    servings_per_container: valueToInput(product.servings_per_container),
    nutrition_basis: normalizeBasis(product.nutrition_basis),
  };
}

function normalizeBasis(value: OFFProduct['nutrition_basis']): NutritionBasis {
  if (value === '100ml') return 'PER_100ML';
  if (value === 'serving') return 'PER_SERVING';
  if (value === 'PER_100ML' || value === 'PER_SERVING' || value === 'PER_CONTAINER') return value;
  return 'PER_100G';
}

function amountUnit(product: OFFProduct) {
  const basis = normalizeBasis(product.nutrition_basis);
  if (basis === 'PER_100ML' || product.product_category === 'BEVERAGE' || product.serving_size_ml || product.container_size_ml) return 'ml';
  return 'g';
}

function defaultAmountForProduct(product: OFFProduct) {
  const basis = normalizeBasis(product.nutrition_basis);
  if (basis === 'PER_SERVING' || basis === 'PER_CONTAINER') return '1';
  return String(product.serving_size_g ?? product.serving_size_ml ?? 100);
}

function amountInputLabel(product: OFFProduct, mode: ConsumeMode) {
  if (mode === 'serving') return `Porciones${product.serving_size_g || product.serving_size_ml ? ` (${product.serving_size_g ?? product.serving_size_ml} ${amountUnit(product)})` : ''}`;
  if (mode === 'container') return 'Fraccion de envase';
  return `Cantidad (${amountUnit(product)})`;
}

function amountPlaceholder(product: OFFProduct, mode: ConsumeMode) {
  if (mode === 'serving') return 'ej. 1';
  if (mode === 'container') return 'ej. 0.5';
  return product.serving_size_g || product.serving_size_ml ? String(product.serving_size_g ?? product.serving_size_ml) : '100';
}

function basisLabel(product: OFFProduct) {
  const basis = normalizeBasis(product.nutrition_basis);
  if (basis === 'PER_100ML') return 'Por 100 ml';
  if (basis === 'PER_SERVING') return 'Por porcion';
  if (basis === 'PER_CONTAINER') return 'Por envase';
  return 'Por 100 g';
}

function getEquivalentAmount(product: OFFProduct, value: number, mode: ConsumeMode) {
  const basis = normalizeBasis(product.nutrition_basis);
  if (basis === 'PER_SERVING') {
    if (mode === 'serving') return value * 100;
    const servingSize = product.serving_size_g ?? product.serving_size_ml;
    return servingSize ? (value / servingSize) * 100 : null;
  }
  if (basis === 'PER_CONTAINER') {
    if (mode === 'container') return value * 100;
    const containerSize = product.container_size_g ?? product.container_size_ml;
    return containerSize ? (value / containerSize) * 100 : null;
  }
  return value;
}

function consumptionLabel(product: OFFProduct, value: number, mode: ConsumeMode) {
  const basis = normalizeBasis(product.nutrition_basis);
  if (basis === 'PER_SERVING' && mode === 'serving') {
    const size = product.serving_size_g ?? product.serving_size_ml;
    return `${value} porcion${value === 1 ? '' : 'es'}${size ? ` (${size} ${amountUnit(product)} c/u)` : ''}`;
  }
  if (basis === 'PER_CONTAINER' && mode === 'container') {
    return `${value} envase${value === 1 ? '' : 's'}`;
  }
  return `${value} ${amountUnit(product)}`;
}

function toManualPayload(form: ManualForm) {
  return Object.fromEntries(
    Object.entries(form).filter(([, value]) => value !== '')
  );
}

function valueToInput(value: number | null | undefined) {
  return value == null ? '' : String(value);
}

function MacroCell({ label, value, unit }: { label: string; value: number | null | undefined; unit: string }) {
  return (
    <div className="macro-cell">
      <span>{label}</span>
      <strong>{value == null ? '-' : value.toFixed(1)}</strong>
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
  5: '#3dbb6e', 4: '#3dbb6e', 3: '#fbbf24', 2: '#f97316', 1: '#f87171', 0: '#8a9088',
};
const CONFIDENCE_LABELS: Record<number, string> = {
  5: 'Alta', 4: 'Buena', 3: 'Media', 2: 'Baja', 1: 'Muy baja', 0: 'No encontrado',
};

function ConfidenceBadge({ level, label }: { level: number; label?: string }) {
  const color = CONFIDENCE_COLORS[level] ?? '#8a9088';
  return (
    <span style={{ color, borderColor: `${color}55`, background: `${color}14` }}>
      {label ?? CONFIDENCE_LABELS[level] ?? '?'}
      <style jsx>{`
        span { height: fit-content; border: 1px solid; border-radius: 9999px; padding: 5px 8px; font-size: 11px; font-weight: 600; white-space: nowrap; }
      `}</style>
    </span>
  );
}
