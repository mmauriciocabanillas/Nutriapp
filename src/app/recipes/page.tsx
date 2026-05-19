'use client';

import { useState, useEffect } from 'react';
import { RecipeBuilder } from '@/components/nutrition/RecipeBuilder';
import type { Recipe } from '@/types/nutrition';

export default function RecipesPage() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [showBuilder, setShowBuilder] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  return (
    <main className="recipes-page">
      <header>
        <div><p>Recetas</p><h1>Mis recetas</h1></div>
        <button onClick={() => setShowBuilder((value) => !value)}>{showBuilder ? 'Cerrar' : '+ Nueva'}</button>
      </header>
      {showBuilder && <section className="builder-shell"><RecipeBuilder onSaved={() => { setShowBuilder(false); load(); }} onCancel={() => setShowBuilder(false)} /></section>}
      {loading && <p className="state">Cargando recetas…</p>}
      {error && <p className="state error">{error}</p>}
      {!loading && !error && recipes.length === 0 && !showBuilder && (
        <section className="empty">
          <span>🍲</span><h2>Aún no tienes recetas</h2><p>Crea una para reutilizar ingredientes reales luego.</p>
          <button onClick={() => setShowBuilder(true)}>Crear receta</button>
        </section>
      )}
      <ul className="recipe-list">
        {recipes.map((recipe) => (
          <li key={recipe.id}>
            <div className="thumb">🍽️</div>
            <div>
              <h2>{recipe.name}</h2>
              <p>{recipe.total_kcal?.toFixed(0) ?? '—'} kcal total · {recipe.servings} porción{recipe.servings === 1 ? '' : 'es'}</p>
              <div><span>P {recipe.total_protein_g?.toFixed(0) ?? '—'}g</span><span>C {recipe.total_carbs_g?.toFixed(0) ?? '—'}g</span><span>G {recipe.total_fat_g?.toFixed(0) ?? '—'}g</span></div>
            </div>
          </li>
        ))}
      </ul>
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
        .recipe-list li { display: flex; gap: 12px; border-radius: 20px; background: var(--color-surface-2); padding: 14px; }
        .thumb { display: grid; place-items: center; width: 64px; height: 64px; flex-shrink: 0; border-radius: 16px; background: var(--color-primary-light); }
        .recipe-list h2 { margin: 0 0 4px; font-size: 15px; }
        .recipe-list p { margin: 0 0 8px; color: var(--color-text-secondary); font-size: 12px; }
        .recipe-list div div { display: flex; gap: 6px; }
        .recipe-list span { border-radius: 9999px; background: var(--color-surface); padding: 4px 8px; font-size: 11px; }
      `}</style>
    </main>
  );
}
