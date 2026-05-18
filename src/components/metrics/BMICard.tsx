type BMICardProps = {
  weightKg: number;
  heightCm: number;
};

function getBmi(weightKg: number, heightCm: number) {
  const heightM = heightCm / 100;
  return weightKg / (heightM * heightM);
}

function getMarkerPosition(bmi: number) {
  const clamped = Math.min(Math.max(bmi, 12), 40);
  return `${((clamped - 12) / 28) * 100}%`;
}

export function BMICard({ weightKg, heightCm }: BMICardProps) {
  if (weightKg <= 0 || heightCm <= 0) return null;

  const bmi = getBmi(weightKg, heightCm);

  return (
    <section className="bmi-card">
      <header>
        <p>Índice de Masa Corporal</p>
        <strong>{bmi.toFixed(1)}</strong>
      </header>

      <div className="bmi-scale" aria-hidden="true">
        <span className="low" />
        <span className="normal" />
        <span className="high" />
        <span className="very-high" />
        <i style={{ left: getMarkerPosition(bmi) }} />
      </div>

      <div className="bmi-labels" aria-hidden="true">
        <span>Bajo</span>
        <span>Normal</span>
        <span>Sobrepeso</span>
        <span>Obesidad</span>
      </div>

      <small>Calculado con tu peso y altura actuales.</small>

      <style jsx>{`
        .bmi-card {
          border-radius: 1rem;
          background: var(--color-surface-2);
          padding: 1rem;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        header p {
          margin: 0 0 4px;
          color: var(--color-text-secondary);
          font-size: 12px;
          font-weight: 600;
        }
        header strong {
          font-size: 2rem;
          line-height: 1;
        }
        .bmi-scale {
          position: relative;
          display: grid;
          grid-template-columns: 6.5fr 6.4fr 5fr 10.1fr;
          height: 10px;
          overflow: visible;
          border-radius: 9999px;
        }
        .bmi-scale span:first-child { border-radius: 9999px 0 0 9999px; }
        .bmi-scale span:last-of-type { border-radius: 0 9999px 9999px 0; }
        .low { background: #60a5fa; }
        .normal { background: var(--color-primary); }
        .high { background: #fbbf24; }
        .very-high { background: #f87171; }
        .bmi-scale i {
          position: absolute;
          top: 50%;
          width: 18px;
          height: 18px;
          border: 3px solid #fff;
          border-radius: 9999px;
          background: var(--color-nav-bg);
          transform: translate(-50%, -50%);
          box-shadow: 0 2px 10px rgb(15 23 42 / 18%);
        }
        .bmi-labels {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 6px;
          color: var(--color-text-secondary);
          font-size: 11px;
        }
        .bmi-labels span { text-align: center; }
        small {
          color: var(--color-text-secondary);
          font-size: 11px;
        }
      `}</style>
    </section>
  );
}
