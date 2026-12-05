import "server-only";
import raw from "./charts.json";
import { heartSchema, sleepSchema, stepsSourceSchema } from "@/lib/validation";
import type { HeartTrend, SleepNights, StepsBySource, Period, Result } from "@/lib/contracts";
const values = {heart: heartSchema.parse(raw.heart), resting: heartSchema.parse(raw.resting), sleep: sleepSchema.parse(raw.sleep), steps: stepsSourceSchema.parse(raw.steps)};
export function chartDemo(kind: "heart" | "resting", period: Period): Result<HeartTrend>;
export function chartDemo(kind: "sleep", period: Period): Result<SleepNights>;
export function chartDemo(kind: "steps", period: Period): Result<StepsBySource>;
export function chartDemo(kind: keyof typeof values, period: Period): Result<HeartTrend | SleepNights | StepsBySource> {
  if (period.from < "2026-09-01" || period.to > "2026-10-01") return {ok: false, error: {kind: "demo_period", message: "A demonstração está disponível em setembro de 2026."}};
  const from_at = period.from + "T00:00:00Z", to_at = period.to + "T00:00:00Z";
  if (kind === "heart" || kind === "resting") return {ok: true, data: {...values[kind], from_at, to_at, series: values[kind].series.map(s => ({...s, points: s.points.filter(p => p.date >= period.from && p.date < period.to)}))}};
  if (kind === "sleep") return {ok: true, data: {...values.sleep, from_at, to_at, series: values.sleep.series.map(s => ({...s, points: s.points.filter(p => p.date > period.from && p.date < period.to)}))}};
  return {ok: true, data: {...values.steps, from_at, to_at, series: values.steps.series.map(s => ({...s, days: s.days.filter(p => p.date >= period.from && p.date < period.to)}))}};
}
