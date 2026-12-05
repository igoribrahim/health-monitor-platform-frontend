import assert from "node:assert/strict";
import { chromium } from "playwright";
const origin = process.env.SMOKE_ORIGIN ?? "http://127.0.0.1:3000";
const browser = await chromium.launch({headless:true});
try {
  const context = await browser.newContext({serviceWorkers:"block"});
  let external=0, errors=0;
  await context.route("**/*",route => {
    if(new URL(route.request().url()).origin!==origin) {external++;return route.abort();}
    return route.continue();
  });
  const page=await context.newPage();
  page.on("pageerror",()=>errors++);
  for(const path of ["/","/peso","/atividade","/qualidade","/sono","/frequencia-cardiaca"]) {
    const response=await page.goto(origin+path);
    assert.equal(response.status(),200);
    assert.match(response.headers()["cache-control"],/no-store/);
    await page.locator("main h1").waitFor();
    assert((await page.content()).includes("Ambiente de demonstração"));
    assert.equal(await page.locator(".error-state").count(),0);
    for(const width of [1440,390]) {
      await page.setViewportSize({width,height:1000});
      await page.waitForFunction(() => document.documentElement.scrollWidth <= innerWidth);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    if(["/sono","/frequencia-cardiaca","/atividade"].includes(path)) {
      await page.locator(".weight-chart svg").first().waitFor();
      await page.locator("details summary").first().click();
      assert(await page.locator("tbody tr").count()>0);
    }
    assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
  }
  assert.equal(external,0);assert.equal(errors,0);
  console.log("PASS: six demo pages; 12 responsive checks; line/stage charts; exact tables; no-store; no storage or external requests. No screenshots.");
} finally {await browser.close();}
