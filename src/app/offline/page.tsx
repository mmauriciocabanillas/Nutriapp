/**
 * app/offline/page.tsx
 *
 * Página de fallback cuando el usuario no tiene conexión.
 * El service worker redirige aquí cuando un documento no está en caché.
 */
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Sin conexión",
};

export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center
                     bg-[var(--color-surface)] px-6 text-center text-[var(--color-text-primary)]">
      {/* Ícono animado */}
      <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full
                      bg-[var(--color-primary-light)] text-5xl">
        📡
      </div>

      <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">Sin conexión</h1>
      <p className="mt-3 max-w-xs text-sm text-[var(--color-text-secondary)]">
        Parece que no tienes acceso a internet. Algunas partes de la app
        funcionan offline — vuelve al inicio para ver lo que está disponible.
      </p>

      <div className="mt-8 flex flex-col gap-3 w-full max-w-xs">
        <Link
          href="/"
          className="w-full rounded-full bg-[var(--color-primary)] px-5 py-3 text-sm
                     font-semibold text-white transition hover:bg-[var(--color-primary-dark)]
                     active:scale-95"
        >
          Ir al dashboard
        </Link>
        <a
          href="/offline"
          className="w-full rounded-full border border-[#d9f1e2] bg-[var(--color-primary-light)] px-5 py-3
                     text-sm font-medium text-[var(--color-primary-dark)] transition
                     hover:border-[var(--color-primary)] active:scale-95"
        >
          Reintentar conexión
        </a>
      </div>

      <p className="mt-10 text-xs text-[var(--color-text-tertiary)]">
        NutriApp guarda en caché el dashboard y tu historial reciente.
      </p>
    </main>
  );
}
