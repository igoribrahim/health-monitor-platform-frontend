/** Startup validation only; no network, secret values or request-derived URLs. */
export function validateRuntime() {
  try {
    const environment=process.env.APP_ENV ?? "local";
    const mode=process.env.PORTAL_MODE ?? "demo";
    if (!["local","azure"].includes(environment) || !["demo","api"].includes(mode)) throw new Error();
    if (environment!=="azure") return;
    if (mode!=="api") throw new Error();
    const web=new URL(process.env.HEALTH_WEB_ORIGIN ?? "");
    const api=new URL(process.env.HEALTH_API_BASE_URL ?? "");
    for (const url of [web,api]) {
      if (url.protocol!=="https:" || url.username || url.password || url.pathname!=="/" || url.search || url.hash || ["localhost","127.0.0.1","[::1]"].includes(url.hostname)) throw new Error();
    }
    if (web.origin===api.origin) throw new Error();
  } catch {throw new Error("Invalid runtime configuration");}
}
