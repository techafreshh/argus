import { chromium } from "playwright";
import fs from "node:fs";

const BASE = "http://127.0.0.1:8011";
const OUT = "public/room";
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
});
await context.addInitScript(() => {
  try {
    localStorage.setItem("argus.onboarded", "1");
  } catch {
    /* storage blocked */
  }
});
const page = await context.newPage();

const captures = [
  ["globe", "/app", 4200],
  ["alerts", "/app/alerts", 2200],
  ["receipts", "/app/receipts", 2200],
  ["analogs", "/app/analogs", 2200],
];

for (const [name, path, wait] of captures) {
  await page.goto(`${BASE}${path}`, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(wait);
  await page.screenshot({
    path: `${OUT}/${name}.jpg`,
    type: "jpeg",
    quality: 90,
    fullPage: false,
  });
  console.log(`captured ${name}.jpg`);
}

await browser.close();
