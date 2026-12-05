import { expandDecimal } from "./decimal";
import { z } from "zod";
import type {
  HealthSummary,
  WeightTrend,
  ActivitySummary,
  DataQuality,
} from "./contracts";
const status = z.enum([
  "available",
  "missing",
  "stale",
  "ambiguous_sources",
  "insufficient_data",
]);
export const count = z.number().int().nonnegative();
const instant = z.string().datetime({ offset: true });
const decimal = z.string().refine((value) => expandDecimal(value) !== null);
const indicator = z.object({
  status,
  value: z.string().nullable().optional(),
  unit: z.string().nullable().optional(),
  timestamp: instant.nullable().optional(),
  end_at: instant.nullable().optional(),
  source: z.string().nullable().optional(),
  limitations: z.array(z.string()),
});
const metric = z.object({
  metric: z.string(),
  count,
  first_at: instant.nullable().optional(),
  last_at: instant.nullable().optional(),
  source_count: count,
  days_with_record_starts: count,
  days_without_record_starts: count,
  status,
  limitations: z.array(z.string()),
});
export const summarySchema: z.ZodType<HealthSummary> = z.object({
  evaluated_at: instant,
  latest_weight: indicator,
  latest_resting_heart_rate: indicator,
  latest_sleep: indicator,
  last_steps_record: indicator,
  metrics: z.array(metric),
  last_import_at: instant.nullable(),
});
export const weightSchema: z.ZodType<WeightTrend> = z.object({
  from_at: instant,
  to_at: instant,
  unit: z.literal("kg"),
  status,
  count,
  points: z.array(
    z.object({
      timestamp: instant,
      end_at: instant,
      value: decimal.nullable(),
      unit: z.literal("kg"),
      source: z.string(),
    }),
  ),
  change_kg: decimal.nullable().optional(),
  change_percent: decimal.nullable().optional(),
  limitations: z.array(z.string()),
});
const activityObject = z.object({
  from_at: instant,
  to_at: instant,
  timezone: z.literal("UTC"),
  days: z.array(
    z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      status,
      steps: count.nullable().optional(),
      unit: z.literal("count"),
      coverage: z.enum([
        "none",
        "partial_intervals",
        "complete_intervals",
        "indeterminate",
      ]),
      measurement_count: count,
      source_count: count,
      sources: z.array(z.string()),
      limitations: z.array(z.string()),
    }),
  ),
  days_with_records: count,
  days_without_records: count,
  days_with_reliable_totals: count,
  coverage_percent: decimal,
});
export const activitySchema: z.ZodType<ActivitySummary> = activityObject;
export const qualitySchema: z.ZodType<DataQuality> = z.object({
  evaluated_at: instant,
  timezone: z.literal("UTC"),
  metrics: z.array(metric),
});

export const heartSchema: z.ZodType<import("./contracts").HeartTrend> = z.object({
  from_at: instant, to_at: instant, metric: z.enum(["heart_rate", "resting_heart_rate"]), unit: z.literal("bpm"), timezone: z.literal("UTC"),
  series: z.array(z.object({source_key: z.string(), source: z.string(), points: z.array(z.object({date: z.string().date(), count, minimum: decimal.nullable(), maximum: decimal.nullable(), mean: decimal.nullable(), rejected: count}))})),
});
export const sleepSchema: z.ZodType<import("./contracts").SleepNights> = z.object({
  from_at: instant, to_at: instant, unit: z.literal("h"), timezone: z.literal("UTC"),
  series: z.array(z.object({source_key: z.string(), source: z.string(), points: z.array(z.object({date: z.string().date(), asleep_hours: decimal.nullable(), core_hours: decimal.nullable(), deep_hours: decimal.nullable(), rem_hours: decimal.nullable(), limitations: z.array(z.string())}))})),
});
export const stepsSourceSchema: z.ZodType<import("./contracts").StepsBySource> = z.object({
  from_at: instant, to_at: instant, unit: z.literal("count"), timezone: z.literal("UTC"),
  series: z.array(z.object({source_key: z.string(), source: z.string(), days: z.array(activityObject.shape.days.element.extend({observed_steps: count.nullable().optional()}))})),
});
