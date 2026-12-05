import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
const origin = process.env.SMOKE_ORIGIN ?? "http://127.0.0.1:3187";
const browser = await chromium.launch({headless:true});
try {
  const context = await browser.newContext({serviceWorkers:"block",hasTouch:true,locale:"pt-BR"});
  let external = 0;
  const errors = [];
  await context.route("**/*",route => {
    if (new URL(route.request().url()).origin !== origin) {external++;return route.abort();}
    return route.continue();
  });
  const page = await context.newPage();
  page.on("pageerror",error => errors.push(error.name));
  await page.goto(origin+"/peso");
  const snapshot = page.getByRole("region",{name:"Composição da avaliação selecionada"});
  const selector = page.getByLabel("Avaliação para composição");
  const snapshotText = async () => snapshot.innerText();
  assert.equal(await selector.inputValue(),"2026-09-29");
  assert.equal(await selector.locator("option").count(),3);
  await snapshot.locator(".recharts-pie-sector").first().waitFor();
  assert.equal(await snapshot.locator(".recharts-pie-sector").count(),2);
  assert.match(await snapshotText(),/29\/09\/2026/);
  assert.match(await snapshotText(),/Peso total\s+90\s+kg/);
  assert.match(await snapshotText(),/20,7 kg/);
  assert.match(await snapshotText(),/23%/);
  assert.match(await snapshotText(),/Dados inteiramente fictícios/);
  for (const [date,remaining] of [["2026-09-02","72,0 kg"],["2026-09-12","71,44 kg"],["2026-09-29","69,3 kg"]]) {
    await selector.selectOption(date);
    await snapshot.getByRole("button",{name:new RegExp("Demais componentes corporais.*"+remaining)}).waitFor();
    assert((await snapshotText()).includes(remaining));
    assert.equal(await snapshot.locator(".recharts-pie-sector").count(),2);
  }
  await page.getByRole("heading",{name:"Evolução do peso",level:1,exact:true}).click();
  let reachedSelector = false;
  for (let index=0;index<50;index++) {
    await page.keyboard.press("Tab");
    reachedSelector = await selector.evaluate(element => element === document.activeElement);
    if (reachedSelector) break;
  }
  assert(reachedSelector,"Assessment selector must be reachable through keyboard navigation");
  const remainingPart = snapshot.getByRole("button",{name:/Demais componentes corporais/});
  await remainingPart.focus();
  await page.getByRole("tooltip").waitFor();
  assert.match(await page.getByRole("tooltip").innerText(),/peso − massa de gordura/);
  await page.keyboard.press("Escape");
  assert.equal(await page.getByRole("tooltip").count(),0);
  await page.getByLabel("Métrica de composição corporal").selectOption("muscleKg");
  const longitudinal = page.locator(".composition-longitudinal");
  assert.equal(await longitudinal.locator(".recharts-line-dot").count(),2);
  assert.equal(await selector.inputValue(),"2026-09-29");
  assert.equal(await snapshot.locator(".recharts-pie-sector").count(),2);
  await page.getByLabel("Métrica de composição corporal").selectOption("fatPercent");
  const screenshotDirectory = process.env.SMOKE_SCREENSHOT_DIR ?? "docs/screenshots/finalization-synthetic";
  await mkdir(screenshotDirectory,{recursive:true});
  for (const width of [1440,390]) {
    await page.setViewportSize({width,height:1000});
    await page.waitForFunction(() => document.documentElement.scrollWidth <= innerWidth);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await remainingPart.tap();
    await page.getByRole("tooltip").waitFor();
    assert.match(await page.getByRole("tooltip").innerText(),/69,3 kg/);
    await page.keyboard.press("Escape");
    await page.getByRole("heading",{name:"Evolução do peso",level:1,exact:true}).click();
    await page.evaluate(() => window.scrollTo(0,0));
    await page.screenshot({path:`${screenshotDirectory}/peso-${width}.png`,fullPage:true});
    await snapshot.screenshot({path:`${screenshotDirectory}/donut-${width}.png`});
  }
  await page.goto(origin+"/peso?from=2026-09-12&to=2026-09-13");
  await selector.waitFor();
  assert.equal(await selector.locator("option").count(),1);
  assert.equal(await selector.inputValue(),"2026-09-12");
  assert.match(await snapshotText(),/Peso total\s+94\s+kg/);
  await page.goto(origin+"/peso?from=2026-09-30&to=2026-10-01");
  await page.getByText("Sem avaliações neste período",{exact:true}).waitFor();
  assert.equal(await selector.count(),0);
  assert.equal(await snapshot.count(),0);
  assert.equal(await page.evaluate(() => localStorage.length+sessionStorage.length),0);
  assert.equal(external,0);
  assert.deepEqual(errors,[]);
  console.log("PASS: latest/selected assessment; three exact differences; two donut parts; reported/calculated percentages; provenance; longitudinal/null muscle preserved; exclusive periods/empty state; keyboard/touch; 1440/390 layouts and screenshots; no storage/external requests.");
} finally {await browser.close();}
