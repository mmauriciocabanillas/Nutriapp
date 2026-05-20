'use client';

import { useState, useCallback } from 'react';
import { getFoodDisplayName } from '@/lib/nutrition/aliases';
import { getFoodSourceLabel, hasCompleteSearchMacros } from '@/lib/nutrition/search-ranking';
import type { FoodMaster } from '@/types/nutrition';

interface FoodSearchProps {
  onSelect: (food: FoodMaster) => void;
  placeholder?: string;
}

function debounce<T extends (...args: Parameters<T>) => void>(fn: T, ms: number): T {
  let timer: ReturnType<typeof setTimeout>;
  return ((...args: Parameters<T>) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  }) as T;
}

export function FoodSearch({ onSelect, placeholder = 'Buscar alimento...' }: FoodSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<FoodMaster[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [isCanonicalResult, setIsCanonicalResult] = useState(false);

  const fetchResults = useCallback(
    debounce(async (q: string) => {
      if (q.trim().length < 2) {
        setResults([]);
        setLoading(false);
        setOpen(false);
        setError('');
        setWarning('');
        setIsCanonicalResult(false);
        setHasSearched(false);
        return;
      }
      setLoading(true);
      setError('');
      setWarning('');
      try {
        const res = await fetch(`/api/foods/search?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? 'No se pudo buscar alimentos');
        setResults(data.foods ?? []);
        setWarning(data.warning ?? '');
        setIsCanonicalResult(Boolean(data.canonical?.isCanonical));
        setHasSearched(true);
        setOpen(true);
      } catch (e) {
        setResults([]);
        setIsCanonicalResult(false);
        setHasSearched(true);
        setOpen(false);
        setError(e instanceof Error ? e.message : 'No se pudo buscar alimentos');
      } finally {
        setLoading(false);
      }
    }, 400),
    []
  );

  function updateQuery(value: string) {
    setQuery(value);
    fetchResults(value);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    updateQuery(e.target.value);
  }

  function handleSelect(food: FoodMaster) {
    onSelect(food);
    setQuery(getFoodDisplayName(food.name));
    setOpen(false);
    setResults([]);
  }

  return (
    <div className="food-search">
      <div className="food-search__input-wrap">
        <span className="food-search__icon">⌕</span>
        <input
          className="food-search__input"
          type="text"
          value={query}
          onChange={handleChange}
          placeholder={placeholder}
          autoComplete="off"
          onFocus={() => results.length > 0 && setOpen(true)}
        />
        {query && !loading && (
          <button className="food-search__clear" onClick={() => updateQuery('')} aria-label="Limpiar búsqueda">
            ×
          </button>
        )}
        {loading && <span className="food-search__spinner" aria-label="Buscando…" />}
      </div>

      {!hasSearched && !loading && !error && (
        <div className="food-search__state">
          <strong>Empieza a escribir para buscar alimentos</strong>
          <span>Usa al menos 2 letras. Los resultados apareceran aqui mismo.</span>
        </div>
      )}

      {loading && (
        <div className="food-search__state">
          <strong>Buscando alimentos...</strong>
          <span>Consultando cache local y fuentes nutricionales.</span>
        </div>
      )}

      {open && results.length > 0 && (
        <ul className="food-search__results" role="listbox">
          {results.map((food, index) => (
            <li
              key={food.id}
              className="food-search__item"
              role="option"
              onMouseDown={() => handleSelect(food)}
            >
              <span className="food-search__badge">🍽️</span>
              <span className="food-search__copy">
                <span className="food-search__name">{getFoodDisplayName(food.name)}</span>
                <span className="food-search__meta">
                  <span className="food-search__kcal">{Math.round(food.kcal)} kcal/100g</span>
                  <span>{food.protein_g.toFixed(1)}g proteína</span>
                </span>
                <span className="food-search__tags">
                  {isCanonicalResult && <span className={index === 0 ? 'food-search__tag-recommended' : ''}>{index === 0 ? 'Recomendado' : 'Variante'}</span>}
                  <span>{getFoodSourceLabel(food.source)}</span>
                  <span>{food.source === 'OFF' ? 'Marca' : 'Generico'}</span>
                  <span>Por 100 g</span>
                  {!hasCompleteSearchMacros(food) && <span className="food-search__tag-warning">Macros incompletos</span>}
                </span>
              </span>
              <span className="food-search__add">+</span>
            </li>
          ))}
        </ul>
      )}

      {open && hasSearched && !loading && !error && query.trim().length >= 2 && results.length === 0 && (
        <p className="food-search__empty">Sin resultados para "{query}".</p>
      )}

      {warning && <p className="food-search__warning">{warning}</p>}
      {error && <p className="food-search__error">{error}</p>}

      <style jsx>{`
        .food-search { width: 100%; display: flex; flex-direction: column; gap: 10px; }
        .food-search__input-wrap { position: relative; }
        .food-search__icon {
          position: absolute; left: 0.9rem; top: 50%;
          transform: translateY(-50%); color: var(--color-text-secondary);
        }
        .food-search__input {
          width: 100%;
          padding: 0.85rem 2.5rem 0.85rem 2.35rem;
          border: 1px solid var(--color-surface-3);
          border-radius: 9999px;
          font-size: 1rem;
          background: var(--color-surface-2);
          color: var(--color-text-primary);
          outline: none;
        }
        .food-search__input:focus { border-color: var(--color-primary); }
        .food-search__clear {
          position: absolute; right: 0.9rem; top: 50%;
          transform: translateY(-50%);
          width: 1.4rem; height: 1.4rem;
          border: 0; border-radius: 9999px;
          background: var(--color-surface-3);
          color: var(--color-text-secondary);
        }
        .food-search__spinner {
          position: absolute; right: 0.875rem; top: 50%;
          transform: translateY(-50%);
          width: 1rem; height: 1rem;
          border: 2px solid var(--color-primary);
          border-top-color: transparent;
          border-radius: 50%;
          animation: spin 0.6s linear infinite;
        }
        .food-search__results {
          width: 100%; margin: 0;
          padding: 0.375rem;
          background: var(--color-surface);
          border: 1px solid var(--color-surface-3);
          border-radius: 1.25rem;
          list-style: none;
          max-height: none; overflow: visible;
        }
        .food-search__item {
          display: flex; align-items: center; gap: 0.75rem;
          padding: 0.75rem; cursor: pointer;
          border-radius: 1rem;
        }
        .food-search__item:hover { background: var(--color-surface-2); }
        .food-search__badge {
          width: 2rem; height: 2rem; display: inline-flex;
          align-items: center; justify-content: center;
          border-radius: 9999px; background: var(--color-primary-light);
        }
        .food-search__copy { display: flex; flex: 1; flex-direction: column; }
        .food-search__name { font-size: 0.9rem; font-weight: 600; color: var(--color-text-primary); }
        .food-search__meta {
          display: flex; gap: 0.5rem; margin-top: 0.125rem;
          font-size: 0.75rem; color: var(--color-text-secondary);
        }
        .food-search__tags {
          display: flex;
          flex-wrap: wrap;
          gap: 0.25rem;
          margin-top: 0.375rem;
          font-size: 0.66rem;
          color: var(--color-text-secondary);
        }
        .food-search__tags span {
          border: 1px solid var(--color-surface-3);
          border-radius: 9999px;
          background: var(--color-surface-2);
          padding: 0.12rem 0.42rem;
        }
        .food-search__tags .food-search__tag-warning {
          border-color: #f59e0b;
          color: #b45309;
          background: #fffbeb;
        }
        .food-search__tags .food-search__tag-recommended {
          border-color: var(--color-primary);
          color: var(--color-primary-dark);
          background: var(--color-primary-light);
          font-weight: 700;
        }
        .food-search__kcal { font-weight: 600; color: var(--color-primary-dark); }
        .food-search__add {
          width: 1.5rem; height: 1.5rem; display: inline-flex;
          align-items: center; justify-content: center;
          border-radius: 9999px; background: var(--color-nav-bg); color: #fff;
        }
        .food-search__empty,
        .food-search__warning,
        .food-search__error {
          margin: 0.375rem 0 0;
          font-size: 0.75rem;
        }
        .food-search__state {
          display: flex;
          flex-direction: column;
          gap: 3px;
          border: 1px dashed var(--color-surface-3);
          border-radius: 1.25rem;
          background: var(--color-surface-2);
          padding: 14px;
        }
        .food-search__state strong { color: var(--color-text-primary); font-size: 13px; }
        .food-search__state span { color: var(--color-text-secondary); font-size: 12px; line-height: 1.35; }
        .food-search__empty { color: var(--color-text-secondary); }
        .food-search__warning { color: #f59e0b; }
        .food-search__error { color: #ef4444; }
        @keyframes spin { to { transform: translateY(-50%) rotate(360deg); } }
      `}</style>
    </div>
  );
}
