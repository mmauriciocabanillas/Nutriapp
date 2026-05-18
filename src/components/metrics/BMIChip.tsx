type BMIChipProps = {
  weightKg: number;
  heightCm: number;
};

function getBmi(weightKg: number, heightCm: number) {
  const heightM = heightCm / 100;
  return weightKg / (heightM * heightM);
}

function getRangeColor(bmi: number) {
  if (bmi < 18.5) return "#60a5fa";
  if (bmi < 25) return "var(--color-primary)";
  if (bmi < 30) return "#fbbf24";
  return "#f87171";
}

export function BMIChip({ weightKg, heightCm }: BMIChipProps) {
  if (weightKg <= 0 || heightCm <= 0) return null;

  const bmi = getBmi(weightKg, heightCm);

  return (
    <span className="bmi-chip">
      <i style={{ background: getRangeColor(bmi) }} />
      IMC: {bmi.toFixed(1)}
      <style jsx>{`
        .bmi-chip {
          width: fit-content;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          border-radius: 9999px;
          background: var(--color-surface-2);
          color: var(--color-text-secondary);
          padding: 8px 12px;
          font-size: 12px;
          font-weight: 600;
        }
        i {
          width: 8px;
          height: 8px;
          border-radius: 9999px;
        }
      `}</style>
    </span>
  );
}
