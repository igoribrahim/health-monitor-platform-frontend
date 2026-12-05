import { afterEach, describe, expect, it, vi } from "vitest";
import { createApiClient } from "@/lib/api-client";
import { getHealthSummary } from "@/lib/data";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
describe("server API boundary", () => {
  it.each([401, 413, 422, 500])(
    "sanitizes HTTP %s without exposing response bodies",
    async (status) => {
      const fetcher = vi
        .fn()
        .mockResolvedValue(new Response("PRIVATE_CANARY", { status }));
      const result = await createApiClient(
        {
          baseUrl: "http://127.0.0.1:8000",
          token: "synthetic-token-at-least-32-characters",
        },
        fetcher,
      ).summary();
      expect(result.ok).toBe(false);
      expect(JSON.stringify(result)).not.toContain("PRIVATE_CANARY");
      expect(fetcher.mock.calls[0][1]).toMatchObject({ cache: "no-store" });
    },
  );
  it("never sends arbitrary patient selectors or untrusted endpoint paths", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(new Response("{}", { status: 500 }));
    await createApiClient(
      {
        baseUrl: "http://127.0.0.1:8000",
        token: "synthetic-token-at-least-32-characters",
      },
      fetcher,
    ).weight({ from: "2026-09-01", to: "2026-10-01" });
    const url = new URL(fetcher.mock.calls[0][0]);
    expect(url.pathname).toBe("/api/v1/patients/me/weight-trend");
    expect([...url.searchParams.keys()]).toEqual(["from", "to"]);
  });
  it("keeps demo independent from configured credentials and all network calls", async () => {
    vi.stubEnv("PORTAL_MODE", "demo");
    vi.stubEnv("HEALTH_API_TOKEN", "PRIVATE_CANARY");
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    const result = await getHealthSummary();
    expect(result.ok).toBe(true);
    expect(fetcher).not.toHaveBeenCalled();
    expect(JSON.stringify(result)).not.toContain("PRIVATE_CANARY");
  });
  it("rejects invalid modes rather than silently falling back to demo", async () => {
    vi.stubEnv("PORTAL_MODE", "invalid");
    expect((await getHealthSummary()).ok).toBe(false);
  });
});
