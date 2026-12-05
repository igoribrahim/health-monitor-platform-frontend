import { afterEach, expect, it, vi } from "vitest";
import { bridgeAuth, readAuthSession } from "@/lib/auth-server";
afterEach(() => vi.unstubAllEnvs());
function configure() { vi.stubEnv("HEALTH_API_BASE_URL", "http://127.0.0.1:8000"); vi.stubEnv("HEALTH_WEB_ORIGIN", "https://portal.test"); }
it("does not turn a missing or invalid session into an authenticated identity", async () => {
    configure();
    const fetcher = vi.fn();
    expect(await readAuthSession("", fetcher)).toEqual({ ok: false, reason: "session" });
    expect(fetcher).not.toHaveBeenCalled();
    fetcher.mockResolvedValue(new Response("PRIVATE_CANARY", { status: 401 }));
    expect(JSON.stringify(await readAuthSession("s".repeat(43), fetcher))).not.toContain("PRIVATE_CANARY");
});
it("forwards only opaque cookies, uses no-store and keeps provider failures generic", async () => {
    configure();
    const fetcher = vi.fn().mockResolvedValue(new Response("PRIVATE_CANARY", { status: 503 }));
    const result = await bridgeAuth(new Request("https://portal.test/auth/login"), "login", fetcher);
    expect(result.headers.get("location")).toBe("https://portal.test/login?reason=provider");
    expect(fetcher.mock.calls[0][1]).toMatchObject({ cache: "no-store", redirect: "manual" });
});
it("refuses cross-origin logout and never offers a production synthetic login action", async () => {
    configure();
    const fetcher = vi.fn();
    expect((await bridgeAuth(new Request("https://portal.test/auth/logout", { method: "POST", headers: { Origin: "https://other.test" } }), "logout", fetcher)).status).toBe(403);
    expect((await bridgeAuth(new Request("https://portal.test/auth/test-login"), "test-login", fetcher)).status).toBe(404);
    expect(fetcher).not.toHaveBeenCalled();
});
it("passes no token body to the browser and accepts only the BFF session cookie", async () => {
    configure();
    const fetcher = vi.fn().mockResolvedValue(new Response("PRIVATE_ACCESS_TOKEN", { status: 303, headers: { Location: "/", "Set-Cookie": "__Host-healthsync-session=" + "s".repeat(43) + "; Path=/; Secure; HttpOnly; SameSite=Lax" } }));
    const result = await bridgeAuth(new Request("https://portal.test/auth/callback?code=synthetic&state=synthetic"), "callback", fetcher);
    expect(result.headers.get("location")).toBe("https://portal.test/acesso");
    expect(await result.text()).toBe("");
    expect(result.headers.get("set-cookie")).toContain("HttpOnly");
});
