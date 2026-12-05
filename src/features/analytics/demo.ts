import "server-only";
import dataset from "./demo.json";
import { weightWindow } from "@/features/treatment/weight-observations";
import type {
  Period,
  Result,
  WeightTrend,
  ActivitySummary,
} from "@/lib/contracts";
import {
  activitySchema,
  qualitySchema,
  summarySchema,
  weightSchema,
} from "@/lib/validation";
export const demoSummary = summarySchema.parse(dataset.summary);
export const demoQuality = qualitySchema.parse(dataset.quality);
export function demoPeriod(kind: "weight", period: Period): Result<WeightTrend>;
export function demoPeriod(
  kind: "activity",
  period: Period,
): Result<ActivitySummary>;
export function demoPeriod(
  kind: "weight" | "activity",
  period: Period,
): Result<WeightTrend> | Result<ActivitySummary> {
  const key = `${period.from}:${period.to}` as keyof typeof dataset.windows;
  const window = dataset.windows[key];
  if (!window && kind === "weight") {
    return {ok:true,data:weightWindow(weightSchema.parse(dataset.windows["2026-09-01:2026-10-01"].weight).points,period)};
  }
  if (!window)
    return {
      ok: false,
      error: {
        kind: "demo_period",
        message:
          "O conjunto demonstrativo cobre setembro de 2026. Escolha datas entre 01/09 e 01/10 (fim exclusivo).",
      },
    };
  return kind === "weight"
    ? { ok: true, data: weightSchema.parse(window.weight) }
    : { ok: true, data: activitySchema.parse(window.activity) };
}
