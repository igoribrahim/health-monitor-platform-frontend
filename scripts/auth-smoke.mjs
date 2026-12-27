// Test-only synthetic OIDC/browser harness. No test identity endpoint exists in app/.
import assert from "node:assert/strict";
import {scopedClinicalSmoke} from "./scoped-clinical-smoke.mjs";
import { spawn, execFileSync } from "node:child_process";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createServer as httpServer, request as httpRequest } from "node:http";
import { createServer as httpsServer } from "node:https";
import { chromium } from "playwright";
const backend = resolve("../health-monitor-platform-backend");
const python = join(backend, ".venv/bin/python");
const database = process.env.SYNTHETIC_AUTH_DATABASE_URL;
assert(database && new URL(database.replace("postgresql+psycopg:", "postgresql:")).pathname === "/healthsync_auth_synthetic");
const temporary = await mkdtemp(join(tmpdir(), "healthsync-auth-"));
const children = [];
let proxy, apiProxy, browser;
const frontendImage=process.env.SMOKE_FRONTEND_IMAGE;
const imageContainer="humantria-web-smoke-"+Date.now();
async function port() { const server = httpServer(); await new Promise(r => server.listen(0, "127.0.0.1", r)); const value = server.address().port; await new Promise(r => server.close(r)); return value; }
function start(command, args, options = {}) { const child = spawn(command, args, { ...options, stdio: ["ignore", "pipe", "pipe"] }); child.stdout.resume(); child.stderr.resume(); children.push(child); return child; }
async function ready(url) { for (let i = 0; i < 150; i++) {
    try {
        if ((await fetch(url)).status < 500)
            return;
    }
    catch { }
    await new Promise(r => setTimeout(r, 200));
} throw new Error("Synthetic server unavailable"); }
try {
    const apiPort = await port(), nextPort = await port(), tlsPort = await port();
    process.env.SYNTHETIC_SMOKE_API_ORIGIN=`http://127.0.0.1:${apiPort}`;
    const origin = `https://${frontendImage ? "portal.synthetic.test" : "127.0.0.1"}:${tlsPort}`;
    execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-subj", "/CN=localhost", "-addext", "subjectAltName=IP:127.0.0.1,DNS:localhost,DNS:portal.synthetic.test,DNS:host.docker.internal", "-keyout", join(temporary, "key.pem"), "-out", join(temporary, "cert.pem")], { stdio: "ignore" });
    assert(process.env.SYNTHETIC_SEED_DATABASE_URL, "Separate synthetic provisioning connection required");
    execFileSync(python, ["-m", "tests.auth_smoke_seed"], { cwd: backend, env: process.env, stdio: "pipe" });
    const apiEnvironment = { ...process.env, SYNTHETIC_AUTH_DATABASE_URL: database, SYNTHETIC_WEB_ORIGIN: origin };
    delete apiEnvironment.SYNTHETIC_SEED_DATABASE_URL;
    delete apiEnvironment.BACKFILL_TEST_CONFIG;
    delete apiEnvironment.RLS_TEST_CONFIG;
    delete apiEnvironment.TEST_DATABASE_URL;
    delete apiEnvironment.DATABASE_URL;
    delete apiEnvironment.TENANCY_MIGRATION_DATABASE_URL;
    delete apiEnvironment.OWNERSHIP_MIGRATION_DATABASE_URL;
    delete apiEnvironment.SYNTHETIC_MIGRATION_DATABASE_URL;
    delete apiEnvironment.SYNTHETIC_WORKER_DATABASE_URL;
    const frontendEnvironment = { ...apiEnvironment };
    delete frontendEnvironment.SYNTHETIC_AUTH_DATABASE_URL;
    start(python, ["-m", "uvicorn", "tests.auth_smoke_app:app", "--host", "127.0.0.1", "--port", String(apiPort), "--no-access-log", "--log-level", "error"], { cwd: backend, env: apiEnvironment });
    await ready(`http://127.0.0.1:${apiPort}/health`);
    if (process.env.SYNTHETIC_TREATMENT === "1") {
        execFileSync(python,["-m","tests.treatment_seed"],{cwd:backend,env:process.env,stdio:"pipe"});
    }
    if (frontendImage) {
        const apiTlsPort=await port();
        apiProxy=httpsServer({key:await readFile(join(temporary,"key.pem")),cert:await readFile(join(temporary,"cert.pem"))},(incoming,outgoing)=>{
            const upstream=httpRequest({hostname:"127.0.0.1",port:apiPort,path:incoming.url,method:incoming.method,headers:incoming.headers},response=>{outgoing.writeHead(response.statusCode,response.headers);response.pipe(outgoing);});
            upstream.on("error",()=>outgoing.writeHead(502).end());incoming.pipe(upstream);
        });
        await new Promise(r=>apiProxy.listen(apiTlsPort,"127.0.0.1",r));
        start("docker",["run","--rm","--name",imageContainer,"--publish",`127.0.0.1:${nextPort}:3000`,
            "--mount",`type=bind,source=${join(temporary,"cert.pem")},target=/tmp/synthetic-ca.pem,readonly`,
            "--env",`HEALTH_WEB_ORIGIN=${origin}`,"--env",`HEALTH_API_BASE_URL=https://host.docker.internal:${apiTlsPort}`,
            "--env","NODE_EXTRA_CA_CERTS=/tmp/synthetic-ca.pem",frontendImage]);
    } else {
    start(process.execPath, ["scripts/start.mjs"], { env: { ...frontendEnvironment, APP_ENV: "local", PORT: String(nextPort), PORTAL_MODE: "api", HEALTH_API_BASE_URL: `http://127.0.0.1:${apiPort}`, HEALTH_WEB_ORIGIN: origin, NEXT_TELEMETRY_DISABLED: "1" } });
    }
    await ready(`http://127.0.0.1:${nextPort}/login`);
    proxy = httpsServer({ key: await readFile(join(temporary, "key.pem")), cert: await readFile(join(temporary, "cert.pem")) }, (incoming, outgoing) => {
        const request = httpRequest({ hostname: "127.0.0.1", port: nextPort, path: incoming.url, method: incoming.method, headers: { ...incoming.headers, "x-forwarded-proto": "https" } }, response => { outgoing.writeHead(response.statusCode, response.headers); response.pipe(outgoing); });
        request.on("error", () => outgoing.writeHead(502).end());
        incoming.pipe(request);
    });
    await new Promise(r => proxy.listen(tlsPort, "127.0.0.1", r));
    browser = await chromium.launch({ headless: true, args:frontendImage ? ["--host-resolver-rules=MAP portal.synthetic.test 127.0.0.1"] : [] });
    let outside = 0;
    const errors = [];
    async function context(oid) {
        const context = await browser.newContext({ ignoreHTTPSErrors: true });
        await context.route("**/*", async (route) => {
            try {
            const url = new URL(route.request().url());
            if (url.origin === origin) {
                // Playwright routes only the first URL in a server redirect chain.
                // Preserve the real login response/cookie but start provider navigation
                // from a document so its wholly synthetic page is intercepted as well.
                if (["/auth/login", "/auth/logout"].includes(url.pathname)) {
                    const upstream = await route.fetch({
                        maxRedirects: 0,
                        ...(frontendImage ? {
                            url: route.request().url().replace("portal.synthetic.test","127.0.0.1"),
                            headers: {...await route.request().allHeaders(),host:new URL(origin).host},
                        } : {}),
                    });
                    const destination = upstream.headers().location;
                    assert.equal(upstream.status(), 303);
                    return route.fulfill({ response: upstream, status: 200, contentType: "text/html", body: `<!doctype html><script>location.replace(${JSON.stringify(destination)})</script>` });
                }
                return route.continue();
            }
            if (url.hostname === "synthetic.ciamlogin.com") {
                let location = origin + "/login";
                if (url.pathname.endsWith("/authorize")) {
                    const code = Buffer.from(JSON.stringify({ oid, nonce: url.searchParams.get("nonce"), challenge: url.searchParams.get("code_challenge") })).toString("base64url");
                    location = origin + "/auth/callback?" + new URLSearchParams({ code, state: url.searchParams.get("state") });
                }
                return route.fulfill({ status: 200, contentType: "text/html", body: `<!doctype html><script>location.replace(${JSON.stringify(location)})</script>` });
            }
            outside++;
            return route.abort();
            } catch {
                errors.push("Synthetic transport failed");
                await route.abort().catch(()=>{});
            }
        });
        const page = await context.newPage();
        page.on("response", response => { const path = new URL(response.url()).pathname; if (path.startsWith("/access/"))
            console.log("Synthetic access operation", path, response.status(), response.headers()["location"]?.split("?")[1] ?? "no reason"); });
        page.on("pageerror", error => errors.push(error.name));
        return { context, page };
    }
    const patient = await context("44444444-4444-4444-8444-444444444444");
    const doctor = await context("55555555-5555-4555-8555-555555555555");
    async function login(who) { await who.page.goto(origin + "/peso"); await who.page.getByRole("heading", { name: "Entrar no HealthSync" }).waitFor(); await who.page.getByRole("button", { name: "Entrar com Microsoft Entra" }).click(); try {
        await who.page.waitForURL("**/acesso", { timeout: 15000 });
    }
    catch {
        console.error("Synthetic login ended at", new URL(who.page.url()).pathname, new URL(who.page.url()).searchParams.get("reason"));
        throw new Error("Synthetic login did not establish session");
    } }
    console.log("Checking synthetic patient login");
    await login(patient);
    if (process.env.SYNTHETIC_TREATMENT === "1") {
        await patient.page.goto(origin+"/peso?period=30d&as_of=2026-03-15");
        await patient.page.getByRole("heading",{name:"Evolução longitudinal do tratamento"}).waitFor();
        await patient.page.getByRole("button",{name:/SYNTHETIC tirzepatide/}).click();
        await patient.page.getByText("SYNTHETIC browser test",{exact:true}).waitFor();
        assert.equal(await patient.page.getByRole("group",{name:"Métricas observadas"}).getByRole("checkbox").count(),4);
        await patient.page.getByLabel("Massa muscular (kg)").uncheck();
        await patient.page.getByLabel("Massa muscular (kg)").check();
        const chart=patient.page.locator(".recharts-wrapper");
        await chart.waitFor();
        assert.equal(await patient.page.locator(".recharts-line").count(),4);
        await patient.page.locator('.recharts-line-dot[name^="Peso (kg)"]').first().hover();
        await patient.page.locator(".recharts-tooltip-wrapper").waitFor({state:"visible"});
        assert((await patient.page.locator(".recharts-tooltip-wrapper").innerText()).includes("kg"));
        assert.equal(await patient.page.locator(".recharts-reference-line").count(),1);
        assert.equal(await patient.page.locator(".recharts-reference-area").count(),1);
        for (const period of ["60d","90d","all"]) {
            await patient.page.locator('select[name="period"]').selectOption(period);
            await patient.page.getByRole("button",{name:"Aplicar período"}).click();
            await patient.page.waitForURL("**/peso?period="+period+"&as_of=2026-03-15");
            await patient.page.getByRole("heading",{name:"Evolução longitudinal do tratamento"}).waitFor();
        }
        assert.equal(await patient.page.getByRole("button",{name:/SYNTHETIC tirzepatide/}).count(),2);
        for (const width of [390,768,1440]) {
            await patient.page.setViewportSize({width,height:900});
            try { await patient.page.waitForFunction(()=>document.documentElement.scrollWidth<=window.innerWidth,undefined,{timeout:5000}); }
            catch(error) {
                console.log("Synthetic layout bounds",await patient.page.evaluate(()=>({viewport:innerWidth,document:document.documentElement.scrollWidth,elements:Array.from(document.querySelectorAll("body *")).filter(element=>!element.closest(".sidebar")&&element.getBoundingClientRect().right>innerWidth+1).map(element=>({tag:element.tagName,className:String(element.className),right:element.getBoundingClientRect().right,width:element.getBoundingClientRect().width})).slice(0,25)})));
                await patient.page.screenshot({path:"/tmp/sprint8-responsive.png",fullPage:true});
                throw error;
            }
        }
        await patient.page.goto(origin+"/peso?period=30d&as_of=2025-01-30");
        await patient.page.getByText("Nenhum registro neste período.",{exact:true}).waitFor();
        await patient.page.goto(origin+"/peso?period=invalid");
        await patient.page.getByText("Período inválido.",{exact:true}).waitFor();
        await patient.page.goto(origin+"/acesso");
        console.log("PASS: synthetic PostgreSQL observations and recorded treatment → FastAPI → authenticated Next /peso → four chart series, markers, phases, periods, empty/error states and responsive widths.");
    }
    console.log("Checking synthetic clinician login");
    await login(doctor);
    await doctor.page.getByText("Nenhum paciente compartilha dados com esta identidade.", { exact: true }).waitFor();
    if (process.env.SYNTHETIC_TREATMENT === "1") {
        const clinicalUrl=origin+"/peso?period=30d&as_of=2026-03-15";
        // Warm the exact same SSR URL in one identity, then request it independently.
        const patientResponse=await patient.page.goto(clinicalUrl);
        assert(patientResponse?.headers()["cache-control"]?.includes("no-store"));
        await patient.page.getByRole("button",{name:/SYNTHETIC tirzepatide/}).waitFor();
        const clinicianResponse=await doctor.page.goto(clinicalUrl);
        assert(clinicianResponse?.headers()["cache-control"]?.includes("no-store"));
        await doctor.page.getByText("Acesso não autorizado. Verifique a configuração da integração no servidor.",{exact:true}).waitFor();
        assert.equal(await doctor.page.getByRole("button",{name:/SYNTHETIC tirzepatide/}).count(),0);
        assert(!(await clinicianResponse.text()).includes("SYNTHETIC tirzepatide"),"Denied SSR body must not contain another session's clinical data");
        const opaque=(await patient.context.cookies()).find(cookie=>cookie.name==="__Host-healthsync-session");
        assert(opaque);
        assert(!JSON.stringify(await patientResponse.allHeaders()).includes(opaque.value),"Clinical response headers must not expose the opaque session");
        assert(!(await patientResponse.text()).includes(opaque.value),"Clinical HTML must not expose the opaque session");
        const anonymous=await browser.newContext({ignoreHTTPSErrors:true});
        try {
            await anonymous.route("**/*",route=>{
                if(new URL(route.request().url()).origin!==origin){outside++;return route.abort();}
                return route.continue();
            });
            const page=await anonymous.newPage();
            await page.goto(clinicalUrl);
            await page.getByRole("heading",{name:"Entrar no HealthSync"}).waitFor();
            assert.equal(await page.getByRole("button",{name:/SYNTHETIC tirzepatide/}).count(),0);
        } finally {await anonymous.close();}
        await patient.page.goto(clinicalUrl);
        await patient.page.getByRole("button",{name:/SYNTHETIC tirzepatide/}).waitFor();
        await patient.page.goto(origin+"/acesso");
        await doctor.page.goto(origin+"/acesso");
        console.log("PASS: warmed clinical SSR response remains no-store and isolated across patient, ungranted clinician and anonymous sessions on the identical URL.");
    }

    await patient.page.getByRole("button", { name: "Conceder acesso de leitura" }).click();
    await patient.page.getByRole("button", { name: "Revogar acesso" }).waitFor();
    await doctor.page.reload();
    await doctor.page.getByRole("button", { name: "Visualizar paciente" }).waitFor();
    await doctor.page.getByRole("button", { name: "Visualizar paciente" }).click();
    await doctor.page.waitForURL(origin + "/");
    await doctor.page.getByRole("heading", { name: "Visão geral", exact: true }).waitFor();
    await patient.page.getByRole("button", { name: "Revogar acesso" }).click();
    await doctor.page.goto(origin + "/peso");
    await doctor.page.getByText("Acesso não autorizado. Verifique a configuração da integração no servidor.", { exact: true }).waitFor();
    await scopedClinicalSmoke({origin,patient,doctor,browser,python,backend});
    const cookies = await patient.context.cookies();
    const session = cookies.find(c => c.name === "__Host-healthsync-session");
    assert(session?.httpOnly && session.secure && session.sameSite === "Lax");
    assert(!(await patient.page.evaluate(() => document.cookie)).includes("healthsync-session"));
    for (const who of [patient, doctor])
        assert.equal(await who.page.evaluate(() => localStorage.length + sessionStorage.length), 0);
    await patient.page.getByRole("button", { name: "Sair", exact: true }).first().click();
    await patient.page.waitForURL("**/login");
    await patient.page.goto(origin + "/peso");
    await patient.page.getByRole("heading", { name: "Entrar no HealthSync" }).waitFor();
    if(frontendImage) {
        let healthy=false;
        for(let attempt=0;attempt<80;attempt++) {
            const state=JSON.parse(execFileSync("docker",["inspect",imageContainer],{encoding:"utf8"}))[0].State;
            if(state.Health.Status==="healthy"){healthy=true;break;}
            await new Promise(r=>setTimeout(r,200));
        }
        assert(healthy,"Frontend Docker health check did not pass");
        const uid=execFileSync("docker",["exec",imageContainer,"node","-e","console.log(process.getuid())"],{encoding:"utf8"}).trim();
        assert.notEqual(uid,"0");
    }
    assert.equal(outside, 0);
    assert.deepEqual(errors, []);
    console.log("PASS: HTTPS synthetic OIDC + PKCE; HttpOnly/Secure session; protected Next/API; patient grant; clinician selection; immediate revocation; logout; no browser tokens/storage or external requests. No real identities.");
}
finally {
    await browser?.close();
    if(frontendImage) {try{execFileSync("docker",["rm","--force",imageContainer],{stdio:"ignore"});}catch{}}
    if(apiProxy){apiProxy.closeAllConnections();await new Promise(r=>apiProxy.close(r));}
    if (proxy) {
        proxy.closeAllConnections();
        await new Promise(r => proxy.close(r));
    }
    for (const child of children)
        child.kill("SIGTERM");
    await rm(temporary, { recursive: true, force: true });
}
