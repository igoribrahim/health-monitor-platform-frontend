import type { components } from "./api-schema";
export type HealthSummary = components["schemas"]["HealthSummary"];
export type WeightTrend = components["schemas"]["WeightTrend"];
export type ActivitySummary = components["schemas"]["ActivitySummary"];
export type DataQuality = components["schemas"]["DataQuality"];
export type MetricQuality = components["schemas"]["MetricQuality"];
export type Indicator = components["schemas"]["Indicator"];
export type Availability = Indicator["status"];
export type Period = { from: string; to: string };
export type PortalError = {
  kind:
    | "unauthorized"
    | "too_large"
    | "invalid_period"
    | "unavailable"
    | "configuration"
    | "invalid_response"
    | "demo_period";
  message: string;
};
export type Result<T> =
  { ok: true; data: T } | { ok: false; error: PortalError };
type HeartTrendContract = components["schemas"]["HeartTrend"];
export type HeartTrend = Omit<HeartTrendContract, "series"> & {series: NonNullable<HeartTrendContract["series"]>};
type SleepNightsContract = components["schemas"]["SleepNights"];
export type SleepNights = Omit<SleepNightsContract, "series"> & {series: NonNullable<SleepNightsContract["series"]>};
type StepsBySourceContract = components["schemas"]["StepsBySource"];
export type StepsBySource = Omit<StepsBySourceContract, "series"> & {series: NonNullable<StepsBySourceContract["series"]>};
