import type { DaySummary } from "@/types/nutrition";

export type ComplianceStatus = "empty" | "partial" | "complete";

export interface ComplianceTargets {
  targetCalories: number;
  targetProteinG: number;
}

export interface ComplianceDay {
  date: string;
  status: ComplianceStatus;
  kcalProgressPct: number | null;
  proteinProgressPct: number | null;
}

export function getComplianceStatus(
  summary: DaySummary | null | undefined,
  targets: ComplianceTargets | null
): ComplianceStatus {
  if (!summary || summary.log_count === 0) return "empty";
  if (!targets || targets.targetCalories <= 0 || targets.targetProteinG <= 0) return "partial";

  const withinCalories =
    summary.total_kcal >= targets.targetCalories * 0.9 &&
    summary.total_kcal <= targets.targetCalories * 1.1;
  const proteinReached = summary.total_protein_g >= targets.targetProteinG;

  return withinCalories && proteinReached ? "complete" : "partial";
}

export function buildComplianceDay(
  date: string,
  summary: DaySummary | null | undefined,
  targets: ComplianceTargets | null
): ComplianceDay {
  return {
    date,
    status: getComplianceStatus(summary, targets),
    kcalProgressPct:
      targets && targets.targetCalories > 0 && summary
        ? Math.round((summary.total_kcal / targets.targetCalories) * 100)
        : null,
    proteinProgressPct:
      targets && targets.targetProteinG > 0 && summary
        ? Math.round((summary.total_protein_g / targets.targetProteinG) * 100)
        : null,
  };
}
