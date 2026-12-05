import type { Period } from "@/lib/contracts";
import type { BodyAssessment } from "./body-fixture";
import { observationBounds, weightWindow } from "./weight-observations";

export function assessmentWeight(assessments: BodyAssessment[], period: Period) {
  return weightWindow(assessments.map(a => ({
    timestamp: a.date + "T00:00:00Z", end_at: a.date + "T00:00:00Z",
    value: a.weightKg, unit: "kg", source: a.source,
  })), period);
}
export function summarizeAssessments(assessments: BodyAssessment[], period: Period) {
  const trend = assessmentWeight(assessments, period);
  return {...observationBounds(trend.points), changeKg: trend.change_kg ?? null,
    changePercent: trend.change_percent ?? null, count: trend.count};
}
