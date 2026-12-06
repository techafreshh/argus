import { chromium } from "playwright";
import fs from "node:fs";

const BASE = "http://127.0.0.1:8011";
const OUT = ".shots/ui-audit";
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
// The first-run wizard is a one-time overlay; mark it done so the audit sees
// the actual room surfaces instead of the onboarding dialog.
await context.addInitScript(() => {
  try {
    localStorage.setItem("argus.onboarded", "1");
  } catch {
    /* storage blocked */
  }
});
const page = await context.newPage();
const errors = [];
page.on("console", (message) => {
  if (message.type() === "error") errors.push(`console: ${message.text()}`);
});
page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));

const routes = [
  ["globe", "/app"],
  ["alerts", "/app/alerts"],
  ["receipts", "/app/receipts"],
  ["reports", "/app/reports"],
  ["spend-eval", "/app/spend-eval"],
  ["analogs", "/app/analogs"],
  ["toolbox", "/app/toolbox"],
  ["watchlist", "/app/watchlist"],
  ["channels", "/app/channels"],
  ["landing", "/"],
];

for (const [name, path] of routes) {
  try {
    await page.goto(`${BASE}${path}`, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForTimeout(name === "landing" ? 4500 : 1800);
    await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: false });
    console.log(`shot ${name}`);
  } catch (error) {
    errors.push(`goto ${path}: ${error.message}`);
  }
}

// The landing's room section: verify the enlarged captures read at size.
try {
  await page.locator(".lp-room").scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/landing-room.png`, fullPage: false });
} catch (error) {
  errors.push(`landing room: ${error.message}`);
}

// Exercise the alert queue: select a row, capture the detail pane.
try {
  await page.goto(`${BASE}/app/alerts`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  const rows = page.locator(".alert-row");
  const count = await rows.count();
  console.log(`alert rows: ${count}`);
  if (count > 0) {
    await rows.first().click();
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${OUT}/alerts-detail.png`, fullPage: false });
  }
} catch (error) {
  errors.push(`alerts interaction: ${error.message}`);
}

// Exercise the globe mode tabs.
try {
  await page.goto(`${BASE}/app`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  await page.getByRole("tab", { name: "SST playback" }).click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/globe-sst.png`, fullPage: false });
} catch (error) {
  errors.push(`globe tabs: ${error.message}`);
}

console.log(JSON.stringify({ errors }, null, 2));
await browser.close();
