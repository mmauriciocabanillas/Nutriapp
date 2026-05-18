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
    } catch (e) {
      setRecipes([]);
      setError(e instanceof Error ? e.message : 'No se pudieron cargar las recetas');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  return (
    <main className="recipes-page">
      <header className="page-header">
        <div>
          <p>Recetas</p>
          <h1>Mis recetas</h1>
        </div>
        <button className="btn btn--primary" onClick={() => setShowBuilder(true)}>
          + Nueva
        </button>
      </header>

      {showBuilder && (
        <div className="builder-card">
          <RecipeBuilder
            onSaved={() => { setShowBuilder(false); load(); }}
            onCancel={() => setShowBuilder(false)}
          />
        </div>
      )}

      {loading && <p className="state">Cargando recetas...</p>}
      {error && <p className="state state--error">{error}</p>}

      {recipes.length === 0 && !showBuilder && !loading && !error && (
        <div className="empty">
          <span>🍲</span>
          <strong>Aún no tienes recetas guardadas</strong>
          <p>Crea tu primera receta para reutilizarla luego.</p>
          <button className="btn btn--primary" onClick={() => setShowBuilder(true)}>Crear receta</button>
        </div>
      )}

      <ul className="recipe-list">
        {recipes.map((recipe) => (
          <li key={recipe.id} className="recipe-card">
            <div className="recipe-card__thumb">🍽️</div>
            <div className="recipe-card__body">
              <span className="recipe-card__name">{recipe.name}</span>
              <div className="recipe-card__meta">
                <span>{recipe.total_kcal?.toFixed(0) ?? '—'} kcal total</span>
                <span>{recipe.servings} porción{recipe.servings !== 1 ? 'es' : ''}</span>
              </div>
              <div className="recipe-card__pills">
                <span>P {recipe.total_protein_g?.toFixed(0) ?? '—'}g</span>
                <span>C {recipe.total_carbs_g?.toFixed(0) ?? '—'}g</span>
                <span>G {recipe.total_fat_g?.toFixed(0) ?? '—'}g</span>
              </div>
            </div>
            <button className="recipe-card__favorite" disabled title="Próximamente">♡</button>
          </li>
        ))}
      </ul>

      <style jsx>{`
        .recipes-page {
          min-height: 100%;
          padding: 1.25rem;
          display: flex;
          flex-direction: column;
          gap: 1rem;
          background: var(--color-surface);
          color: var(--color-text-primary);
        }
        .page-header { display: flex; align-items: center; justify-content: space-between; }
        .page-header p {
          margin: 0 0 4px;
          color: var(--color-text-secondary);
          font-size: 11px;
          font-weight: 600;
          letter-spacing: .12em;
          text-transform: uppercase;
        }
        .page-header h1 { font-size: 1.5rem; font-weight: 700; margin: 0; }
        .builder-card {
          padding: 1.25rem;
          background: var(--color-surface-2);
          border-radius: 1.25rem;
        }
        .empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          padding: 24px 16px;
          text-align: center;
          border-radius: 20px;
          background: var(--color-surface-2);
        }
        .empty span { font-size: 32px; }
        .empty strong { font-size: 16px; }
        .empty p {
          margin: 0 0 4px;
          color: var(--color-text-secondary);
          font-size: 13px;
        }
        .state {
          margin: 0;
          padding: 0.875rem 1rem;
          border-radius: 0.875rem;
          border: 1px solid var(--color-surface-3);
          background: var(--color-surface-2);
          color: var(--color-text-secondary);
          font-size: 0.875rem;
        }
        .state--error { color: #ef4444; }
        .recipe-list {
          list-style: none;
          margin: 0;
          padding: 0;
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }
        .recipe-card {
          display: flex;
          gap: 0.75rem;
          padding: 0.875rem;
          border-radius: 1.125rem;
          background: var(--color-surface-2);
        }
        .recipe-card__thumb {
          display: flex;
          width: 4.5rem;
          height: 4.5rem;
          align-items: center;
          justify-content: center;
          border-radius: 0.875rem;
          background: var(--color-primary-light);
          font-size: 1.4rem;
        }
        .recipe-card__body {
          min-width: 0;
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .recipe-card__name {
          font-size: 0.95rem;
          font-weight: 600;
        }
        .recipe-card__meta {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
          font-size: 0.75rem;
          color: var(--color-text-secondary);
        }
        .recipe-card__pills {
          display: flex;
          gap: 0.35rem;
          margin-top: 2px;
        }
        .recipe-card__pills span {
          border-radius: 9999px;
          background: var(--color-surface);
          padding: 0.2rem 0.45rem;
          font-size: 0.7rem;
        }
        .recipe-card__favorite {
          border: 0;
          background: transparent;
          color: var(--color-text-secondary);
          font-size: 1.1rem;
          opacity: 0.45;
        }
        .btn {
          padding: 0.6rem 1rem;
          border-radius: 9999px;
          font-size: 0.875rem;
          font-weight: 600;
          border: none;
          cursor: pointer;
        }
        .btn--primary {
          background: var(--color-primary);
          color: #fff;
        }
      `}</style>
    </main>
  );
}
