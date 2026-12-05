import "server-only";
import { z } from "zod";
export const sessionCookie = "__Host-healthsync-session";
export const patientCookie = "__Host-healthsync-patient";
const flowCookie = "__Host-healthsync-flow";
const opaque = /^[A-Za-z0-9_-]{32,100}$/;
const patientSchema = z.object({ id: z.uuid(), label: z.string().max(200) });
export const authSessionSchema = z.object({ identity_id: z.uuid(), role: z.enum(["PATIENT", "CLINICIAN"]), csrf_token: z.string().regex(/^[a-f0-9]{64}$/), expires_at: z.iso.datetime({ offset: true }), patients: z.array(patientSchema), clinicians: z.array(patientSchema) });
export type AuthSession = z.infer<typeof authSessionSchema>;
export type SessionResult = {
    ok: true;
    data: AuthSession;
} | {
    ok: false;
    reason: "session" | "denied" | "provider";
};
export function backendUrl(): URL {
    const url = new URL(process.env.HEALTH_API_BASE_URL ?? "");
    if (url.username || url.password || url.pathname !== "/" || url.search || url.hash || (url.protocol !== "https:" && !(url.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname))))
        throw new Error("Invalid API configuration");
    return url;
}
function webOrigin(): string {
    const url = new URL(process.env.HEALTH_WEB_ORIGIN ?? "");
    if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" || url.search || url.hash)
        throw new Error("Invalid web configuration");
    return url.origin;
}
export function safeCookies(header: string): string {
    return header.split(";").map(part => part.trim()).filter(part => {
        const [name, value] = part.split("=");
        return [sessionCookie, flowCookie].includes(name) && opaque.test(value ?? "");
    }).join("; ");
}
export async function readAuthSession(value: string, fetcher: typeof fetch = fetch): Promise<SessionResult> {
    if (!opaque.test(value))
        return { ok: false, reason: "session" };
    try {
        const response = await fetcher(new URL("/api/v1/auth/session", backendUrl()), { headers: { Cookie: `${sessionCookie}=${value}` }, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15000) });
        if (!response.ok)
            return { ok: false, reason: response.status === 401 ? "session" : response.status === 403 ? "denied" : "provider" };
        const parsed = authSessionSchema.safeParse(await response.json());
        return parsed.success ? { ok: true, data: parsed.data } : { ok: false, reason: "provider" };
    }
    catch {
        return { ok: false, reason: "provider" };
    }
}
const privateHeaders = { "Cache-Control": "no-store", "Referrer-Policy": "strict-origin" };
function redirect(path: string): Response { try {
    return new Response(null, { status: 303, headers: { ...privateHeaders, Location: new URL(path, webOrigin()).href } });
}
catch {
    return new Response("Identity configuration unavailable", { status: 503, headers: privateHeaders });
} }
function forwardCookies(response: Response, upstream: Response) {
    for (const cookie of upstream.headers.getSetCookie()) {
        if ([sessionCookie, flowCookie].some(name => cookie.startsWith(name + "=")))
            response.headers.append("Set-Cookie", cookie);
    }
}
export async function bridgeAuth(request: Request, action: string, fetcher: typeof fetch = fetch): Promise<Response> {
    if (!["login", "callback", "logout"].includes(action))
        return new Response(null, { status: 404, headers: privateHeaders });
    if (request.method !== (action === "logout" ? "POST" : "GET"))
        return new Response(null, { status: 405, headers: privateHeaders });
    try {
        if (action === "logout" && request.headers.get("origin") !== webOrigin())
            return new Response(null, { status: 403, headers: privateHeaders });
        const url = new URL("/api/v1/auth/" + action, backendUrl());
        if (action === "callback") {
            const source = new URL(request.url);
            for (const name of ["code", "state", "error"]) {
                const values = source.searchParams.getAll(name);
                if (values.length > 1)
                    return redirect("/login?reason=session");
                if (values.length)
                    url.searchParams.set(name, values[0]);
            }
        }
        const headers: Record<string, string> = { Cookie: safeCookies(request.headers.get("cookie") ?? "") };
        if (action === "logout") {
            const form = await request.formData();
            headers["X-CSRF-Token"] = String(form.get("csrf") ?? "");
            headers.Origin = webOrigin();
        }
        const upstream = await fetcher(url, { method: request.method, headers, cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(15000) });
        if (upstream.status !== 303)
            return redirect("/login?reason=" + (upstream.status === 403 ? "denied" : upstream.status === 401 ? "session" : "provider"));
        const location = upstream.headers.get("location") ?? "/login?reason=provider";
        const destination = new URL(location, webOrigin());
        if (destination.origin !== webOrigin() && !destination.hostname.endsWith(".ciamlogin.com") && destination.hostname !== "login.microsoftonline.com")
            return redirect("/login?reason=provider");
        if (destination.protocol !== "https:" || destination.username || destination.password)
            return redirect("/login?reason=provider");
        const response = new Response(null, { status: 303, headers: { ...privateHeaders, Location: action === "callback" && location === "/" ? new URL("/acesso", webOrigin()).href : destination.href } });
        forwardCookies(response, upstream);
        if (action === "logout")
            response.headers.append("Set-Cookie", `${patientCookie}=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax`);
        return response;
    }
    catch {
        return redirect("/login?reason=provider");
    }
}
export async function bridgeAccess(request: Request, action: string, fetcher: typeof fetch = fetch): Promise<Response> {
    if (request.method !== "POST" || !["grant", "revoke", "select"].includes(action))
        return new Response(null, { status: 405, headers: privateHeaders });
    try {
        if (request.headers.get("origin") !== webOrigin())
            return new Response(null, { status: 403, headers: privateHeaders });
        const form = await request.formData();
        const headers = { Cookie: safeCookies(request.headers.get("cookie") ?? ""), Origin: webOrigin(), "X-CSRF-Token": String(form.get("csrf") ?? ""), "Content-Type": "application/json" };
        let path = "/api/v1/access/shares", method = "POST", body: string | undefined;
        if (action === "revoke") {
            path += "/" + z.uuid().parse(form.get("share_id"));
            method = "DELETE";
        }
        else if (action === "select") {
            path = "/api/v1/access/select";
            body = JSON.stringify({ patient_id: z.uuid().parse(form.get("patient_id")) });
        }
        else {
            const expires = String(form.get("expires_at") ?? "");
            body = JSON.stringify({ clinician_id: z.uuid().parse(form.get("clinician_id")), expires_at: expires ? new Date(expires + "Z").toISOString() : null });
        }
        const upstream = await fetcher(new URL(path, backendUrl()), { method, headers, body, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15000) });
        if (!upstream.ok)
            return redirect("/acesso?reason=" + (upstream.status === 401 ? "session" : "denied"));
        const response = redirect(action === "select" ? "/" : "/acesso");
        if (action === "select")
            response.headers.append("Set-Cookie", `${patientCookie}=${z.uuid().parse(form.get("patient_id"))}; Path=/; Max-Age=1800; Secure; HttpOnly; SameSite=Lax`);
        return response;
    }
    catch {
        return redirect("/acesso?reason=denied");
    }
}
