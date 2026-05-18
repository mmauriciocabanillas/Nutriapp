'use client';

import { useRouter } from 'next/navigation';
import ExportPanel from '@/components/export/ExportPanel';

export default function ExportPage() {
  const router = useRouter();

  return (
    <main className="export-page">
      <header>
        <button onClick={() => router.back()} aria-label="Volver">←</button>
        <div>
          <p>Ajustes</p>
          <h1>Exportar datos</h1>
        </div>
      </header>
      <ExportPanel />

      <style jsx>{`
        .export-page {
          min-height: 100%;
          padding: 1.25rem;
          display: flex;
          flex-direction: column;
          gap: 1rem;
          background: var(--color-surface);
          color: var(--color-text-primary);
        }
        header {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        header button {
          width: 38px;
          height: 38px;
          border: 0;
          border-radius: 9999px;
          background: var(--color-surface-2);
        }
        header p {
          margin: 0 0 4px;
          color: var(--color-text-secondary);
          font-size: 11px;
          font-weight: 600;
          letter-spacing: .12em;
          text-transform: uppercase;
        }
        header h1 {
          margin: 0;
          font-size: 1.5rem;
          font-weight: 700;
        }
      `}</style>
    </main>
  );
}
