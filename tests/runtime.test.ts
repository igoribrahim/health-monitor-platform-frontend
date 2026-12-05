import { afterEach, expect, it, vi } from "vitest";
import { validateRuntime } from "@/lib/runtime-config";
import { GET } from "@/app/health/route";
afterEach(() => vi.unstubAllEnvs());
it("rejects unsafe Azure startup and preserves explicit local demo", () => {
  vi.stubEnv("APP_ENV", "azure");
  vi.stubEnv("PORTAL_MODE", "demo");
  expect(() => validateRuntime()).toThrow("Invalid runtime configuration");
  vi.stubEnv("PORTAL_MODE", "api");
  vi.stubEnv("HEALTH_WEB_ORIGIN", "https://portal.test");
  vi.stubEnv("HEALTH_API_BASE_URL", "http://127.0.0.1:8000");
  expect(() => validateRuntime()).toThrow("Invalid runtime configuration");
  vi.stubEnv("HEALTH_API_BASE_URL", "https://api.internal.test");
  expect(() => validateRuntime()).not.toThrow();
  vi.stubEnv("APP_ENV", "local");
  vi.stubEnv("PORTAL_MODE", "demo");
  expect(() => validateRuntime()).not.toThrow();
});
it("serves a no-store health response without authentication or configuration values", async () => {
  const result=GET();
  expect(result.status).toBe(200);
  expect(result.headers.get("Cache-Control")).toContain("no-store");
  expect(await result.json()).toEqual({status:"ok"});
});

it("overwrites forwarded routing headers without changing the CSRF Origin", async () => {
  vi.stubEnv("APP_ENV", "azure");
  vi.stubEnv("HEALTH_WEB_ORIGIN", "https://portal.test");
  const {NextRequest}=await import("next/server");
  const {proxy}=await import("@/proxy");
  const response=proxy(new NextRequest("http://internal/peso",{headers:{
    "x-forwarded-host":"attacker.test","x-forwarded-proto":"http",
    "forwarded":"host=attacker.test", "origin":"https://attacker.test",
    "x-healthsync-path":"/login",
  }}));
  expect(response.headers.get("x-middleware-request-x-forwarded-host")).toBe("portal.test");
  expect(response.headers.get("x-middleware-request-x-healthsync-path")).toBe("/peso");
  expect(response.headers.get("x-middleware-request-origin")).toBe("https://attacker.test");
});
