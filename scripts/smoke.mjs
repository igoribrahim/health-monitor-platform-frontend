import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { mkdir, readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";

const screenshotDirectory = process.env.SMOKE_SCREENSHOT_DIR ?? "docs/screenshots/sprint-5";
const canary = "SPRINT4_SYNTHETIC_SECRET_CANARY_NOT_A_REAL_CREDENTIAL";
let backendRequests = 0;
const trap = createServer((_, response) => {
  backendRequests++;
  response.writeHead(500).end();
});
await new Promise((resolve) => trap.listen(0, "127.0.0.1", resolve));
const trapUrl = `http://127.0.0.1:${trap.address().port}`;
const reservation = createServer();
await new Promise((resolve) => reservation.listen(0, "127.0.0.1", resolve));
const port = reservation.address().port;
await new Promise((resolve) => reservation.close(resolve));
const origin = `http://127.0.0.1:${port}`;
const server = spawn(
  process.execPath,
  ["scripts/start.mjs"],
  {
    env: {
      ...process.env,
      NEXT_TELEMETRY_DISABLED: "1",
      PORTAL_MODE: "demo",
      APP_ENV: "local",
      PORT: String(port),
      HEALTH_API_BASE_URL: trapUrl,
      HEALTH_API_TOKEN: canary,
    },
    stdio: ["ignore", "pipe", "pipe"],
  },
);
const errors = [];
server.stderr.on("data", () => errors.push("server-stderr"));
server.stdout.resume();
let browser;
try {
  let ready = false;
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      if ((await fetch(origin)).ok) {
        ready = true;
        break;
      }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  assert(ready, "Local demo did not become ready");
  const favicon = await fetch(origin + "/icon.svg");
  assert.equal(favicon.status, 200);
  assert.match(favicon.headers.get("content-type"), /image\/svg/);
  assert.match(await favicon.text(), /viewBox="0 0 64 64"/);
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const requests = [];
  page.on("request", (request) => requests.push(request));
  page.on("pageerror", () => errors.push("browser-page-error"));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push("browser-console-error");
  });
  const routes = [
    ["/", "Visão geral"],
    ["/peso", "Evolução do peso"],
    ["/atividade", "Atividade física"],
    ["/qualidade", "Qualidade dos dados"],
  ];
  await mkdir(screenshotDirectory, { recursive: true });
  for (const width of [1440, 1024, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const [path, heading] of routes) {
      const response = await page.goto(`${origin}${path}`);
      assert.equal(response.status(), 200);
      assert.match(response.headers()["cache-control"], /no-store/);
      await page.getByRole("heading", { name: heading, level: 1 }).waitFor();
      await page.getByRole("link", { name: "HealthSync — início" }).waitFor();
      assert.match(await page.title(), /HealthSync/);
      await page
        .getByText("Ambiente de demonstração", { exact: true })
        .waitFor();
      await page.waitForTimeout(100);
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        `Horizontal document overflow: ${path} at ${width}`,
      );
      assert(
        !(await page.content()).includes(canary),
        "Secret in rendered document",
      );
      assert.equal(
        await page.evaluate(() => localStorage.length + sessionStorage.length),
        0,
      );
      if (width === 1440 || (width === 390 && path === "/")) {
        await page.screenshot({
          path: `${screenshotDirectory}/${path === "/" ? "overview" : path.slice(1)}-${width}.png`,
          fullPage: true,
        });
      }
    }
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`${origin}/peso`);
  await page.getByLabel("De", { exact: true }).fill("2026-09-10");
  await page.getByLabel("Até (exclusivo)", { exact: true }).fill("2026-09-20");
  await page.getByRole("button", { name: /Aplicar/ }).click();
  await page.waitForURL(/from=2026-09-10/);
  assert.equal(
    await page.getByLabel("De", { exact: true }).inputValue(),
    "2026-09-10",
  );
  // Three observed samples separated by missing days must stay discrete.
  const weightPanel = page.locator(".source-weight-panel");
  await weightPanel.locator(".recharts-line-dot").first().waitFor();
  assert.equal(await weightPanel.locator(".recharts-line-dot").count(), 3);
  for (const curve of await weightPanel.locator(".recharts-line-curve").all()) {
    const path = await curve.getAttribute("d") ?? "";
    assert(!/[LCQSA]/i.test(path), "Weight curve connects across missing days");
  }
  await weightPanel.locator("details summary").click();
  assert.equal(await weightPanel.locator("tbody tr").count(), 3);
  for (const value of ["73,3", "73,1", "72,8"]) assert((await weightPanel.innerText()).includes(value));
  await page.goto(`${origin}/peso?from=invalid&to=2026-10-01`);
  await page.locator(".error-state[role=alert]").waitFor();
  await page.goto(origin);
  await page.keyboard.press("Tab");
  assert.equal(
    await page.locator(":focus").textContent(),
    "Pular para o conteúdo",
  );
  await page.keyboard.press("Enter");
  assert.equal(new URL(page.url()).hash, "#main-content");
  for (const request of requests) {
    assert.equal(
      new URL(request.url()).origin,
      origin,
      "External browser request",
    );
    assert(
      !JSON.stringify(request.headers()).includes(canary),
      "Secret in browser request",
    );
  }
  async function scan(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) await scan(path);
      else {
        const content = await readFile(path, "utf8");
        assert(
          !content.includes(canary) && !content.includes("HEALTH_API_TOKEN"),
          "Credential in browser bundle",
        );
      }
    }
  }
  await scan(".next/static");
  assert.equal(backendRequests, 0, "Demo contacted configured backend");
  assert.deepEqual(errors, [], "Unexpected browser/server errors");
  console.log(
    "PASS: four routes; 16 responsive checks; period interaction; keyboard skip; three exact weight points and preserved gaps; no-store; no browser storage; zero backend/external requests; no credentials in browser assets.",
  );
} finally {
  await browser?.close();
  server.kill("SIGTERM");
  await new Promise((resolve) => trap.close(resolve));
}
