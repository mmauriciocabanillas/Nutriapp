'use client';

import { useRouter } from 'next/navigation';
import { DayView } from '@/components/nutrition/DayView';

interface DiaryPageProps {
  searchParams: { date?: string };
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function DiaryPage({ searchParams }: DiaryPageProps) {
  const router = useRouter();
  const date = searchParams.date ?? todayIso();

  return (
    <main className="diary-page">
      <header className="diary-header">
        <h1 className="diary-header__title">Diario</h1>
        <input
          type="date"
          defaultValue={date}
          className="diary-header__date"
          onChange={(e) => router.push(`/diary?date=${e.target.value}`)}
        />
      </header>
      <DayView date={date} />

      <style jsx>{`
        .diary-page {
          min-height: 100%;
          background: var(--color-surface);
          color: var(--color-text-primary);
        }
        .diary-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 1.25rem 1.25rem 0;
        }
        .diary-header__title {
          font-size: 1.5rem;
          font-weight: 700;
          margin: 0;
        }
        .diary-header__date {
          border: 1px solid var(--color-surface-3);
          border-radius: 9999px;
          padding: 0.4rem 0.75rem;
          font-size: 0.875rem;
          background: var(--color-surface-2);
          color: var(--color-text-primary);
        }
      `}</style>
    </main>
  );
}
