import assert from "node:assert/strict";
import { readFile, readdir, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";
const origin = process.env.INTEGRATION_ORIGIN;
const api = process.env.HEALTH_API_BASE_URL;
const token = process.env.HEALTH_API_TOKEN;
const phase = process.env.INTEGRATION_PHASE;
assert(
  origin &&
    api &&
    token &&
    ["healthy", "failure", "unauthorized"].includes(phase),
);
assert.equal(new URL(origin).hostname, "127.0.0.1");
assert.equal(new URL(api).hostname, "127.0.0.1");
const prefix = "/api/v1/patients/me/";
const headers = { Authorization: `Bearer ${token}` };
const definitions = [
  ["/", "health-summary"],
  ["/peso", "weight-trend"],
  ["/atividade", "activity-summary"],
  ["/qualidade", "data-quality"],
];
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    locale: "pt-BR",
  });
  async function visit(url) {
    const response = await page.goto(url);
    await page.locator("main h1").waitFor();
    return response;
  }
  const requests = [];
  const errors = [];
  page.on("request", (request) => requests.push(request));
  page.on("pageerror", () => errors.push("page-error"));
  if (phase === "healthy") {
    const live = await (await fetch(api + "/openapi.json")).json();
    const snapshot = JSON.parse(
      await readFile("docs/contracts/analytics.openapi.json", "utf8"),
    );
    for (const [, suffix] of definitions)
      assert.deepEqual(
        live.paths[prefix + suffix],
        snapshot.paths[prefix + suffix],
      );
    for (const name of [
      "HealthSummary",
      "WeightTrend",
      "ActivitySummary",
      "DataQuality",
    ])
      assert.deepEqual(
        live.components.schemas[name],
        snapshot.components.schemas[name],
      );
    await mkdir("docs/screenshots/sprint-5", { recursive: true });
    for (const [path, suffix] of definitions) {
      const query = ["/peso", "/atividade"].includes(path)
        ? "?from=2026-09-01&to=2026-10-01"
        : "";
      const response = await fetch(api + prefix + suffix + query, { headers });
      assert.equal(response.status, 200);
      assert.match(response.headers.get("cache-control"), /no-store/);
      const body = await response.text();
      assert(!body.includes("SYNTHETIC_OUT_OF_SCOPE_CANARY"));
      const payload = JSON.parse(body);
      if (["health-summary", "data-quality"].includes(suffix)) {
        assert.equal(
          payload.metrics.find((metric) => metric.metric === "weight").count,
          10003,
        );
        assert.equal(
          payload.metrics.find((metric) => metric.metric === "steps").count,
          3,
        );
      }
      if (suffix === "weight-trend") assert.equal(payload.count, 2);
      const rendered = await visit(origin + path);
      assert.equal(rendered.status(), 200);
      assert.match(rendered.headers()["cache-control"], /no-store/);
      await page.getByRole("link", { name: "HealthSync — início" }).waitFor();
      assert.match(await page.title(), /HealthSync/);
      assert.equal(
        await page.locator(".error-state").count(),
        0,
        "Actual response rejected by frontend Zod",
      );
      assert(!(await page.content()).includes(token));
      assert(!(await page.content()).includes("SYNTHETIC_OUT_OF_SCOPE_CANARY"));
      if (path === "/" || path === "/peso")
        await page.locator(".recharts-line-curve").waitFor();
      await page.screenshot({
        path: `docs/screenshots/sprint-5/integration-${suffix}.png`,
        fullPage: true,
      });
    }
    await visit(origin);
    await page
      .locator(".indicator-value")
      .filter({ hasText: /^70,2\s*kg$/ })
      .waitFor();
    await page
      .locator(".indicator-value")
      .filter({ hasText: /^0\s*passos$/ })
      .waitFor();
    await page.getByText("Desatualizado", { exact: true }).first().waitFor();
    await visit(origin + "/atividade");
    await page.getByText("Fontes ambíguas", { exact: true }).waitFor();
    await page.getByText("0 passos", { exact: true }).waitFor();
    await visit(origin + "/peso?from=2026-08-01&to=2026-08-02");
    await page
      .getByText("Sem medições de peso neste período", { exact: true })
      .waitFor();
    await visit(origin + "/peso?from=2026-09-01&to=2026-09-02");
    assert.equal(
      await page.getByText("Não disponível", { exact: true }).count(),
      2,
    );
    await visit(origin + "/peso?from=2026-01-01&to=2026-01-02");
    await page
      .locator(".error-state")
      .filter({ hasText: "registros demais" })
      .waitFor();
    const invalid = await fetch(
      api + prefix + "weight-trend?from=invalid&to=2026-10-01",
      { headers },
    );
    assert.equal(invalid.status, 422);
    const oversized = await fetch(
      api + prefix + "weight-trend?from=2026-01-01&to=2026-01-02",
      { headers },
    );
    assert.equal(oversized.status, 413);
    for (const [, suffix] of definitions) {
      assert.equal((await fetch(api + prefix + suffix)).status, 401);
      assert.equal(
        (
          await fetch(api + prefix + suffix, {
            headers: { Authorization: "Bearer synthetic-wrong-token" },
          })
        ).status,
        401,
      );
      assert.equal(
        (
          await fetch(api + prefix + suffix + "?patient_id=synthetic-peer", {
            headers,
          })
        ).status,
        400,
      );
    }
    await visit(origin + "/peso?from=invalid&to=2026-10-01");
    await page
      .locator(".error-state")
      .filter({ hasText: "período válido" })
      .waitFor();
  } else {
    const result = await fetch(api + prefix + "health-summary", { headers });
    assert.equal(result.status, phase === "failure" ? 500 : 200);
    for (const [path] of definitions) {
      await visit(origin + path);
      await page
        .locator(".error-state")
        .filter({
          hasText:
            phase === "failure"
              ? "Não foi possível consultar"
              : "Acesso não autorizado",
        })
        .first()
        .waitFor();
      const html = await page.content();
      assert(!html.includes(token));
      assert(!html.includes("permission denied"));
      assert(!html.includes("Ambiente de demonstração"));
    }
  }
  for (const request of requests) {
    assert.equal(new URL(request.url()).origin, origin);
    assert(!JSON.stringify(request.headers()).includes(token));
  }
  async function scan(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) await scan(path);
      else {
        const body = await readFile(path, "utf8");
        assert(!body.includes(token));
        assert(!body.includes("HEALTH_API_TOKEN"));
      }
    }
  }
  await scan(".next/static");
  assert.equal(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
    0,
  );
  assert.deepEqual(errors, []);
  console.log(
    `PASS: real HTTP integration phase=${phase}; same-origin browser; no token exposure or persistent storage.`,
  );
} finally {
  await browser.close();
}
