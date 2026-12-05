import { describe, expect, it, vi, afterEach } from "vitest";
import fixtures from "@/features/analytics/demo.json";
import {
  activitySchema,
  qualitySchema,
  summarySchema,
  weightSchema,
} from "@/lib/validation";
import { createApiClient } from "@/lib/api-client";
import { getHealthSummary } from "@/lib/data";
import openapi from "../docs/contracts/analytics.openapi.json";
vi.mock("next/headers", () => ({cookies: async () => ({get: (name:string) => name === "__Host-healthsync-session" ? {value:"s".repeat(43)} : undefined})}));
const config = {
  baseUrl: "http://127.0.0.1:8000",
  token: "synthetic-token-at-least-32-characters",
};
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
describe("contract and integration boundaries", () => {
  it("validates every deterministic demo response against the API schemas", () => {
    expect(summarySchema.safeParse(fixtures.summary).success).toBe(true);
    expect(qualitySchema.safeParse(fixtures.quality).success).toBe(true);
    for (const window of Object.values(fixtures.windows)) {
      expect(weightSchema.safeParse(window.weight).success).toBe(true);
      expect(activitySchema.safeParse(window.activity).success).toBe(true);
    }
  });
  it("exports exactly the eight authorized analytics OpenAPI routes", () => {
    expect(Object.keys(openapi.paths).sort()).toEqual(
      [
        "activity-summary",
        "data-quality",
        "health-summary",
        "weight-trend",
        "heart-rate-trend",
        "resting-heart-rate-trend",
        "sleep-nights",
        "steps-by-source",
      ].sort().map((path) => `/api/v1/patients/me/${path}`),
    );
  });
  it("defaults to demo with no network calls", async () => {
    vi.stubEnv("PORTAL_MODE", undefined);
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    expect((await getHealthSummary()).ok).toBe(true);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("returns a typed response and sends the capability only to the server API", async () => {
    const fetcher = vi.fn().mockResolvedValue(Response.json(fixtures.summary));
    const result = await createApiClient(config, fetcher).summary();
    expect(result).toEqual({ ok: true, data: fixtures.summary });
    expect(fetcher.mock.calls[0][1]).toMatchObject({
      headers: { Authorization: `Bearer ${config.token}` },
      cache: "no-store",
      redirect: "error",
    });
  });
  it("rejects malformed successful responses without exposing input", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(Response.json({ secret: "PRIVATE_CANARY" }));
    const result = await createApiClient(config, fetcher).summary();
    expect(result.ok ? null : result.error.kind).toBe("invalid_response");
    expect(JSON.stringify(result)).not.toContain("PRIVATE_CANARY");
  });
  it("does not replace an unavailable real API with demo data", async () => {
    vi.stubEnv("PORTAL_MODE", "api");
    vi.stubEnv("HEALTH_API_BASE_URL", config.baseUrl);
    vi.stubEnv("HEALTH_API_TOKEN", config.token);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("PRIVATE_CANARY")),
    );
    const result = await getHealthSummary();
    expect(result.ok ? null : result.error.kind).toBe("unavailable");
    expect(JSON.stringify(result)).not.toContain("PRIVATE_CANARY");
  });
});

it("accepts exact scientific Decimal strings from the live PostgreSQL API", () => {
  const window = Object.values(fixtures.windows)[0].weight;
  const candidate = {
    ...window,
    points: [
      {
        timestamp: "2026-09-01T12:00:00Z",
        end_at: "2026-09-01T12:00:00Z",
        source: "Synthetic",
        unit: "kg",
        value: "0E-12",
      },
    ],
    change_kg: "1E-12",
  };
  expect(weightSchema.safeParse(candidate).success).toBe(true);
});
