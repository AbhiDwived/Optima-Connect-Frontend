import { chromium } from "playwright-core";
import fs from "fs";

const CHROME_PATH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const BASE_URL = process.env.BASE_URL || "http://localhost:3005";

async function main() {
  console.log(`Checking Mobile Guardrails against ${BASE_URL} at 390x844...`);
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"],
  });

  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });

  const page = await context.newPage();
  const apiCalls = [];
  let rawHtmlBytes = 0;

  page.on("request", (req) => {
    const url = req.url();
    if (url.includes("/api/") && !url.includes("/_next/")) {
      apiCalls.push(url);
    }
  });

  page.on("response", async (res) => {
    if (res.url() === `${BASE_URL}/` || res.url() === `${BASE_URL}`) {
      try {
        const body = await res.body();
        rawHtmlBytes = body.length;
      } catch (e) {}
    }
  });

  await page.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForTimeout(5000);

  const domStats = await page.evaluate(() => {
    const all = Array.from(document.querySelectorAll("*"));
    let hidden = 0;
    for (const el of all) {
      if (window.getComputedStyle(el).display === "none") {
        hidden++;
      }
    }
    return {
      total: all.length,
      hidden,
      hiddenPct: (hidden / all.length) * 100,
    };
  });

  await browser.close();

  console.log("\n=== MOBILE GUARDRAILS CHECK ===");
  console.log(`Home Total DOM: ${domStats.total}`);
  console.log(`Home Hidden Share: ${domStats.hiddenPct.toFixed(1)}%`);
  console.log(`Home Raw HTML: ${(rawHtmlBytes / 1024).toFixed(1)} KB`);
  console.log(`Anonymous API Calls (5s): ${apiCalls.length} ->`, apiCalls);

  const failures = [];
  if (domStats.hiddenPct > 15) {
    failures.push(`Hidden share exceeded 15% (actual: ${domStats.hiddenPct.toFixed(1)}%)`);
  }
  if (apiCalls.length > 2) {
    failures.push(`Anonymous API calls in 5s exceeded 2 (actual: ${apiCalls.length})`);
  }

  if (failures.length > 0) {
    console.error("\n❌ Guardrail check FAILED:");
    for (const f of failures) console.error(" - " + f);
    process.exit(1);
  } else {
    console.log("\n✅ All critical mobile guardrails PASSED!");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
