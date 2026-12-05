import { render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import HeartPage from "@/app/frequencia-cardiaca/page";
import SleepPage from "@/app/sono/page";
import { createApiClient } from "@/lib/api-client";
import { getHeartTrend, getSleepNights, getStepsBySource } from "@/lib/data";
import { heartSchema, sleepSchema, stepsSourceSchema } from "@/lib/validation";
import raw from "@/features/analytics/charts.json";
vi.mock("@/components/clinical-chart", () => ({ClinicalChart: ({title}: {title:string}) => <h2>{title}</h2>}));
afterEach(() => vi.unstubAllEnvs());
it("renders heart and resting rate as separate observed series", async () => {
  vi.stubEnv("PORTAL_MODE", "demo");
  render(await HeartPage({searchParams:Promise.resolve({})}));
  expect(screen.getByRole("heading",{name:"Frequência cardíaca observada"})).toBeInTheDocument();
  expect(screen.getByText(/Não há sessões de exercício/)).toBeInTheDocument();
});
it("renders sleep duration and stage charts with explicit night semantics", async () => {
  vi.stubEnv("PORTAL_MODE", "demo");
  render(await SleepPage({searchParams:Promise.resolve({})}));
  expect(screen.getByRole("heading",{name:"Estágios de sono observados"})).toBeInTheDocument();
  expect(screen.getByText(/Noite = meio-dia/)).toBeInTheDocument();
});
it("does not fetch on invalid chart periods", async () => {
  const fetcher = vi.fn(); vi.stubGlobal("fetch",fetcher);
  render(await SleepPage({searchParams:Promise.resolve({from:"invalid",to:"2026-01-01"})}));
  expect(screen.getByRole("alert")).toBeInTheDocument();
  expect(fetcher).not.toHaveBeenCalled(); vi.unstubAllGlobals();
});
it("validates all synthetic chart response shapes", () => {
  expect(heartSchema.safeParse(raw.heart).success).toBe(true);
  expect(heartSchema.safeParse(raw.resting).success).toBe(true);
  expect(sleepSchema.safeParse(raw.sleep).success).toBe(true);
  expect(stepsSourceSchema.safeParse(raw.steps).success).toBe(true);
});
it("keeps new demo charts independent of configured API credentials", async () => {
  vi.stubEnv("PORTAL_MODE", "demo");
  const fetcher = vi.fn(); vi.stubGlobal("fetch",fetcher);
  const period={from:"2026-09-01",to:"2026-10-01"};
  for (const result of await Promise.all([getHeartTrend(period),getSleepNights(period),getStepsBySource(period)])) expect(result.ok).toBe(true);
  expect(fetcher).not.toHaveBeenCalled();vi.unstubAllGlobals();
});
it("validates each fixed chart route and sanitizes failures", async () => {
  const fetcher=vi.fn().mockResolvedValue(Response.json({private:"SYNTHETIC_CANARY"},{status:500}));
  const client=createApiClient({baseUrl:"http://127.0.0.1:8000",token:"synthetic-token-with-32-characters"},fetcher);
  const period={from:"2026-09-01",to:"2026-10-01"};
  for (const call of [client.heart,client.restingHeart,client.sleep,client.stepsBySource]) {
    const result=await call(period);expect(result.ok).toBe(false);expect(JSON.stringify(result)).not.toContain("SYNTHETIC_CANARY");
  }
  expect(fetcher.mock.calls.map(c => new URL(c[0]).pathname)).toEqual(["heart-rate-trend","resting-heart-rate-trend","sleep-nights","steps-by-source"].map(s=>"/api/v1/patients/me/"+s));
});
