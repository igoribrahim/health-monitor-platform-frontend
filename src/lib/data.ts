import "server-only";
import { chartDemo } from "@/features/analytics/chart-demo";
import { cookies } from "next/headers";
import { patientCookie, sessionCookie } from "./auth-server";
import { createApiClient } from "./api-client";
import {
  demoPeriod,
  demoQuality,
  demoSummary,
} from "@/features/analytics/demo";
import type {
  ActivitySummary,
  DataQuality,
  HealthSummary,
  Period,
  Result,
  WeightTrend,
} from "./contracts";
export function portalMode(): "demo" | "api" | "invalid" {
  const mode = process.env.PORTAL_MODE ?? "demo";
  return mode === "demo" || mode === "api" ? mode : "invalid";
}
const configurationError = {
  ok: false as const,
  error: {
    kind: "configuration" as const,
    message: "A integração com a API não está configurada corretamente.",
  },
};
async function api() {
  const store=await cookies();
  return createApiClient({
    baseUrl: process.env.HEALTH_API_BASE_URL ?? "",
    cookie: store.get(sessionCookie)?.value ?? "",
    patient: store.get(patientCookie)?.value,
  });
}
export async function getHealthSummary(): Promise<Result<HealthSummary>> {
  return portalMode() === "demo"
    ? { ok: true, data: demoSummary }
    : portalMode() === "api"
      ? (await api()).summary()
      : configurationError;
}
export async function getWeightTrend(
  period: Period,
): Promise<Result<WeightTrend>> {
  return portalMode() === "demo"
    ? demoPeriod("weight", period)
    : portalMode() === "api"
      ? (await api()).weight(period)
      : configurationError;
}
export async function getActivitySummary(
  period: Period,
): Promise<Result<ActivitySummary>> {
  return portalMode() === "demo"
    ? demoPeriod("activity", period)
    : portalMode() === "api"
      ? (await api()).activity(period)
      : configurationError;
}
export async function getDataQuality(): Promise<Result<DataQuality>> {
  return portalMode() === "demo"
    ? { ok: true, data: demoQuality }
    : portalMode() === "api"
      ? (await api()).quality()
      : configurationError;
}

export async function getHeartTrend(period: Period, resting = false) {
  if (portalMode() === "demo") return chartDemo(resting ? "resting" : "heart", period);
  return portalMode() === "api" ? (resting ? (await api()).restingHeart(period) : (await api()).heart(period)) : configurationError;
}
export async function getSleepNights(period: Period) {
  if (portalMode() === "demo") return chartDemo("sleep", period);
  return portalMode() === "api" ? (await api()).sleep(period) : configurationError;
}
export async function getStepsBySource(period: Period) {
  if (portalMode() === "demo") return chartDemo("steps", period);
  return portalMode() === "api" ? (await api()).stepsBySource(period) : configurationError;
}

export async function getTreatmentTimeline(period: import("@/features/treatment/timeline-contract").TreatmentPeriod, asOf?: string) {
  return portalMode() === "api" ? (await api()).treatment(period,asOf) : configurationError;
}
