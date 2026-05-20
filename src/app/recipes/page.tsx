'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { RecipeBuilder } from '@/components/nutrition/RecipeBuilder';
import { MEAL_TYPE_LABELS, type MealType, type Recipe } from '@/types/nutrition';

type RecipeDetail = Recipe & {
  ingredients?: Array<{ grams: number }>;
};

const PORTION_OPTIONS = [0.5, 1, 1.5, 2];

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function recipeTotalYieldGrams(recipe: RecipeDetail | null): number {
  return recipe?.ingredients?.reduce((sum, ingredient) => sum + Number(ingredient.grams ?? 0), 0) ?? 0;
}

export default function RecipesPage() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [showBuilder, setShowBuilder] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/recipes');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'No se pudieron cargar las recetas');
      setRecipes(data.recipes ?? []);
    } catch (caught) {
      setRecipes([]);
      setError(caught instanceof Error ? caught.message : 'No se pudieron cargar las recetas');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleDeleteRecipe(recipe: Recipe) {
    const confirmed = window.confirm(
      'Eliminar esta receta no eliminará comidas ya registradas en tu diario.'
    );
    if (!confirmed) return;

    setDeletingId(recipe.id);
    setError('');
    try {
      const res = await fetch(`/api/recipes/${recipe.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? 'No se pudo eliminar la receta');
      }
      setRecipes((current) => current.filter((item) => item.id !== recipe.id));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo eliminar la receta');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className="recipes-page">
      <header>
        <div><p>Recetas</p><h1>Mis recetas</h1></div>
        <button onClick={() => setShowBuilder((value) => !value)}>{showBuilder ? 'Cerrar' : '+ Nueva'}</button>
      </header>

      {showBuilder && (
        <section className="builder-shell">
          <RecipeBuilder onSaved={() => { setShowBuilder(false); load(); }} onCancel={() => setShowBuilder(false)} />
        </section>
      )}

      {loading && <p className="state">Cargando recetas...</p>}
      {error && <p className="state error">{error}</p>}

      {!loading && !error && recipes.length === 0 && !showBuilder && (
        <section className="empty">
          <span>🍲</span>
          <h2>Aun no tienes recetas</h2>
          <p>Crea una para reutilizar ingredientes reales luego.</p>
          <button onClick={() => setShowBuilder(true)}>Crear receta</button>
        </section>
      )}

      <ul className="recipe-list">
        {recipes.map((recipe) => (
          <li key={recipe.id}>
            <div className="thumb">🍽️</div>
            <div className="recipe-copy">
              <h2>{recipe.name}</h2>
              <p>{recipe.total_kcal?.toFixed(0) ?? '-'} kcal total · {recipe.servings} porcion{recipe.servings === 1 ? '' : 'es'}</p>
              <div className="macro-row">
                <span>P {recipe.total_protein_g?.toFixed(0) ?? '-'}g</span>
                <span>C {recipe.total_carbs_g?.toFixed(0) ?? '-'}g</span>
                <span>G {recipe.total_fat_g?.toFixed(0) ?? '-'}g</span>
              </div>
            </div>
            <div className="recipe-actions">
              <button className="recipe-add" onClick={() => setSelectedRecipe(recipe)}>
                Agregar al diario
              </button>
              <button
                className="recipe-delete"
                onClick={() => handleDeleteRecipe(recipe)}
                disabled={deletingId === recipe.id}
              >
                {deletingId === recipe.id ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </li>
        ))}
      </ul>

      {selectedRecipe && (
        <AddRecipeToDiarySheet
          recipe={selectedRecipe}
          onClose={() => setSelectedRecipe(null)}
        />
      )}

      <style jsx>{`
        .recipes-page { min-height: 100%; padding: 20px; display: flex; flex-direction: column; gap: 16px; color: var(--color-text-primary); }
        header { display: flex; justify-content: space-between; align-items: center; }
        header p { margin: 0 0 4px; color: var(--color-text-secondary); font-size: 12px; text-transform: uppercase; letter-spacing: .08em; }
        header h1 { margin: 0; font-size: 24px; }
        header button, .empty button { border: 0; border-radius: 9999px; background: var(--color-primary); color: #fff; padding: 10px 14px; font-weight: 600; }
        .builder-shell { border-radius: 24px; background: var(--color-surface-2); border: 1px solid var(--color-surface-3); padding: 12px; }
        .state { margin: 0; border-radius: 16px; background: var(--color-surface-2); padding: 16px; color: var(--color-text-secondary); }
        .state.error { background: #fef2f2; color: #dc2626; }
        .empty { display: flex; flex-direction: column; align-items: center; gap: 8px; border-radius: 20px; background: var(--color-surface-2); padding: 24px; text-align: center; }
        .empty span { font-size: 32px; }
        .empty h2 { margin: 0; font-size: 16px; }
        .empty p { margin: 0; color: var(--color-text-secondary); font-size: 13px; }
        .recipe-list { display: flex; flex-direction: column; gap: 10px; list-style: none; margin: 0; padding: 0; }
        .recipe-list li { display: flex; align-items: center; gap: 12px; border-radius: 20px; background: var(--color-surface-2); padding: 14px; }
        .thumb { display: grid; place-items: center; width: 56px; height: 56px; flex-shrink: 0; border-radius: 16px; background: var(--color-primary-light); }
        .recipe-copy { flex: 1; min-width: 0; }
        .recipe-list h2 { margin: 0 0 4px; font-size: 15px; }
        .recipe-list p { margin: 0 0 8px; color: var(--color-text-secondary); font-size: 12px; }
        .macro-row { display: flex; flex-wrap: wrap; gap: 6px; }
        .macro-row span { border-radius: 9999px; background: var(--color-surface); padding: 4px 8px; font-size: 11px; }
        .recipe-actions {
          display: flex;
          flex-direction: column;
          gap: 8px;
          align-items: stretch;
        }
        .recipe-add,
        .recipe-delete {
          border: 0;
          border-radius: 9999px;
          padding: 9px 12px;
          font-size: 12px;
          font-weight: 700;
          white-space: nowrap;
        }
        .recipe-add { background: var(--color-nav-bg); color: #fff; }
        .recipe-delete { background: #fef2f2; color: #b91c1c; }
        .recipe-delete:disabled { opacity: .6; }
      `}</style>
    </main>
  );
}

function AddRecipeToDiarySheet({ recipe, onClose }: { recipe: Recipe; onClose: () => void }) {
  const [detail, setDetail] = useState<RecipeDetail | null>(null);
  const [mealDate, setMealDate] = useState(todayIso());
  const [mealType, setMealType] = useState<MealType>('lunch');
  const [portionMultiplier, setPortionMultiplier] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    fetch(`/api/recipes/${recipe.id}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? 'No se pudo cargar la receta');
        if (active) setDetail(data);
      })
      .catch((caught) => {
        if (active) setError(caught instanceof Error ? caught.message : 'No se pudo cargar la receta');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [recipe.id]);

  const servings = Number(detail?.servings ?? recipe.servings ?? 1) || 1;
  const totalYieldGrams = recipeTotalYieldGrams(detail);
  const grams = totalYieldGrams > 0 ? (totalYieldGrams / servings) * portionMultiplier : 0;
  const kcal = ((detail?.total_kcal ?? recipe.total_kcal ?? 0) / servings) * portionMultiplier;
  const protein = ((detail?.total_protein_g ?? recipe.total_protein_g ?? 0) / servings) * portionMultiplier;
  const carbs = ((detail?.total_carbs_g ?? recipe.total_carbs_g ?? 0) / servings) * portionMultiplier;
  const fat = ((detail?.total_fat_g ?? recipe.total_fat_g ?? 0) / servings) * portionMultiplier;

  async function handleConfirm() {
    if (!grams || grams <= 0) {
      setError('No se pudo calcular el peso real de la porcion desde los ingredientes.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/meal-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipe_id: recipe.id,
          meal_date: mealDate,
          meal_type: mealType,
          grams: +grams.toFixed(2),
          notes: `${portionMultiplier} porcion${portionMultiplier === 1 ? '' : 'es'} de receta`,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'No se pudo agregar la receta al diario');
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo agregar la receta al diario');
    } finally {
      setSaving(false);
    }
  }

  const modalRoot = typeof document !== 'undefined'
    ? document.getElementById('app-modal-root')
    : null;

  if (!modalRoot) return null;

  return createPortal(
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Agregar receta al diario"
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="sheet" onClick={(event) => event.stopPropagation()}>
        <header>
          <div>
            <p>Agregar al diario</p>
            <h2>{recipe.name}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar">×</button>
        </header>

        <div className="sheet-body">
          {loading ? (
            <div className="sheet-state">Cargando receta...</div>
          ) : (
            <>
            <section className="form-grid">
              <label>
                Fecha
                <input type="date" value={mealDate} onChange={(event) => setMealDate(event.target.value)} />
              </label>
              <label>
                Comida
                <select value={mealType} onChange={(event) => setMealType(event.target.value as MealType)}>
                  {(Object.keys(MEAL_TYPE_LABELS) as MealType[]).map((type) => (
                    <option key={type} value={type}>{MEAL_TYPE_LABELS[type]}</option>
                  ))}
                </select>
              </label>
            </section>

            <section className="portion-card">
              <span>Porciones</span>
              <div className="portion-options">
                {PORTION_OPTIONS.map((value) => (
                  <button
                    type="button"
                    key={value}
                    className={portionMultiplier === value ? 'active' : ''}
                    onClick={() => setPortionMultiplier(value)}
                  >
                    {value}x
                  </button>
                ))}
              </div>
              <small>
                {grams > 0
                  ? `${grams.toFixed(0)}g calculados desde ingredientes reales`
                  : 'No se pudo calcular gramos desde ingredientes.'}
              </small>
            </section>

            <section className="nutrition-preview">
              {[
                ['kcal', kcal.toFixed(0)],
                ['Proteina', `${protein.toFixed(1)}g`],
                ['Carbos', `${carbs.toFixed(1)}g`],
                ['Grasas', `${fat.toFixed(1)}g`],
              ].map(([label, value]) => (
                <div key={label}>
                  <strong>{value}</strong>
                  <span>{label}</span>
                </div>
              ))}
            </section>
            </>
          )}

          {error && <p className="sheet-error">{error}</p>}
        </div>

        <footer>
          <button type="button" className="secondary" onClick={onClose}>Cancelar</button>
          <button type="button" className="primary" onClick={handleConfirm} disabled={loading || saving || grams <= 0}>
            {saving ? 'Agregando...' : 'Confirmar'}
          </button>
        </footer>
      </div>

      <style jsx>{`
        .sheet-backdrop {
          position: absolute;
          inset: 0;
          z-index: var(--z-modal);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          background: rgba(17, 24, 39, 0.3);
          pointer-events: auto;
        }
        .sheet {
          display: flex;
          flex-direction: column;
          width: min(100%, 430px);
          max-height: calc(100% - 32px);
          overflow: hidden;
          border-radius: 24px;
          background: var(--color-surface);
          padding: 18px;
          box-shadow: 0 -16px 40px rgba(15, 23, 42, 0.18);
          pointer-events: auto;
        }
        .sheet-body {
          min-height: 0;
          overflow-y: auto;
          padding-right: 2px;
          scrollbar-width: none;
        }
        .sheet-body::-webkit-scrollbar { display: none; }
        header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
        header p { margin: 0 0 4px; color: var(--color-primary-dark); font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
        header h2 { margin: 0; font-size: 20px; }
        header button { width: 32px; height: 32px; border: 0; border-radius: 999px; background: var(--color-surface-2); color: var(--color-text-secondary); font-size: 20px; }
        .sheet-state,
        .portion-card,
        .nutrition-preview,
        .form-grid label {
          border: 1px solid var(--color-surface-3);
          border-radius: 18px;
          background: var(--color-surface-2);
        }
        .sheet-state { padding: 16px; color: var(--color-text-secondary); }
        .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        label { display: flex; flex-direction: column; gap: 7px; padding: 12px; font-size: 12px; font-weight: 700; color: var(--color-text-secondary); }
        input, select {
          width: 100%;
          border: 1px solid var(--color-surface-3);
          border-radius: 999px;
          background: #fff;
          color: var(--color-text-primary);
          padding: 9px 10px;
          outline: none;
        }
        input:focus, select:focus { border-color: var(--color-primary); }
        .portion-card { margin-top: 10px; padding: 14px; }
        .portion-card > span { display: block; margin-bottom: 10px; font-size: 12px; font-weight: 800; color: var(--color-text-secondary); text-transform: uppercase; letter-spacing: .06em; }
        .portion-options { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
        .portion-options button {
          border: 1px solid var(--color-surface-3);
          border-radius: 999px;
          background: #fff;
          padding: 9px 0;
          font-weight: 800;
          color: var(--color-text-primary);
        }
        .portion-options button.active { background: var(--color-nav-bg); color: #fff; border-color: var(--color-nav-bg); }
        .portion-card small { display: block; margin-top: 10px; color: var(--color-text-secondary); }
        .nutrition-preview { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 10px; padding: 12px; background: var(--color-primary-light); border-color: #d9f1e2; }
        .nutrition-preview div { display: flex; flex-direction: column; align-items: center; gap: 2px; }
        .nutrition-preview strong { font-size: 15px; }
        .nutrition-preview span { font-size: 11px; color: var(--color-text-secondary); }
        .sheet-error { margin: 12px 0 0; border-radius: 14px; background: #fef2f2; color: #dc2626; padding: 10px 12px; font-size: 13px; }
        footer { display: flex; flex-shrink: 0; gap: 10px; margin-top: 16px; }
        footer button { flex: 1; border: 0; border-radius: 999px; padding: 12px 14px; font-weight: 800; }
        footer .secondary { background: var(--color-surface-2); color: var(--color-text-primary); }
        footer .primary { background: var(--color-primary); color: #fff; }
        footer button:disabled { opacity: .55; }
      `}</style>
    </div>
  ,
    modalRoot
  );
}
