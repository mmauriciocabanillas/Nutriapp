"use client";

import { addDays, format, parseISO, startOfWeek } from "date-fns";
import { es } from "date-fns/locale";
import { useRouter } from "next/navigation";
import { DayView } from "@/components/nutrition/DayView";

interface DiaryPageProps {
  searchParams: { date?: string };
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function DiaryPage({ searchParams }: DiaryPageProps) {
  const router = useRouter();
  const date = searchParams.date ?? todayIso();
  const activeDate = parseISO(date);
  const weekStart = startOfWeek(activeDate, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));

  return (
    <main className="diary-page">
      <header className="diary-header">
        <div>
          <p>Comidas del día</p>
          <h1>{format(activeDate, "d 'de' MMMM", { locale: es })}</h1>
        </div>
        <input
          type="date"
          value={date}
          className="diary-header__date"
          onChange={(event) => router.push(`/diary?date=${event.target.value}`)}
        />
      </header>

      <nav className="week-strip" aria-label="Semana">
        {weekDays.map((day) => {
          const value = format(day, "yyyy-MM-dd");
          const active = value === date;
          return (
            <button
              key={value}
              className={active ? "active" : ""}
              onClick={() => router.push(`/diary?date=${value}`)}
            >
              <span>{format(day, "EEEEE", { locale: es })}</span>
              <strong>{format(day, "d")}</strong>
            </button>
          );
        })}
      </nav>

      <DayView date={date} />

      <style jsx>{`
        .diary-page { min-height: 100%; background: var(--color-surface); color: var(--color-text-primary); }
        .diary-header { display: flex; align-items: center; justify-content: space-between; padding: 20px 20px 12px; }
        .diary-header p { margin: 0 0 4px; color: var(--color-text-secondary); font-size: 12px; text-transform: uppercase; letter-spacing: .08em; }
        .diary-header h1 { margin: 0; font-size: 24px; text-transform: capitalize; }
        .diary-header__date { border: 1px solid var(--color-surface-3); border-radius: 9999px; padding: 8px 12px; background: var(--color-surface-2); color: var(--color-text-primary); }
        .week-strip { display: grid; grid-template-columns: repeat(7, 1fr); gap: 8px; padding: 0 20px 4px; }
        .week-strip button { display: flex; min-height: 58px; flex-direction: column; align-items: center; justify-content: center; gap: 2px; border: 0; border-radius: 18px; background: var(--color-surface-2); color: var(--color-text-secondary); }
        .week-strip button.active { background: var(--color-nav-bg); color: #fff; }
        .week-strip span { font-size: 11px; text-transform: uppercase; }
        .week-strip strong { font-size: 16px; }
      `}</style>
    </main>
  );
}
