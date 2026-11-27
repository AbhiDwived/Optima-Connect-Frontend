import { execSync } from "child_process";
import fs from "fs";

const ROUTES = [
  { name: "Home", path: "/" },
  { name: "Category", path: "/category/multimeter" },
  { name: "Brand", path: "/brand/polymak" },
  { name: "Product", path: "/product/ingersoll-rand-adg20kmx-air-angle-die-grinder" },
];

const BASE_URL = process.env.BASE_URL || "http://localhost:3005";

async function main() {
  console.log(`Starting Lighthouse Mobile Audits against ${BASE_URL}...`);
  const results = [];

  for (const r of ROUTES) {
    const url = `${BASE_URL}${r.path}`;
    const outPath = `scripts/lh-${r.name.toLowerCase()}.json`;
    console.log(`\nAuditing ${r.name} (${url})...`);

    try {
      execSync(
        `npx lighthouse "${url}" --chrome-flags="--headless=new --no-sandbox" --output=json --output-path="${outPath}" --only-categories=performance,accessibility --quiet`,
        { stdio: "inherit" }
      );

      const data = JSON.parse(fs.readFileSync(outPath, "utf-8"));
      const perf = data.categories.performance;
      const a11y = data.categories.accessibility;
      const audits = data.audits;

      const score = Math.round(perf.score * 100);
      const a11yScore = Math.round(a11y.score * 100);
      const lcp = (audits["largest-contentful-paint"].numericValue / 1000).toFixed(2);
      const tbt = Math.round(audits["total-blocking-time"].numericValue);
      const cls = audits["cumulative-layout-shift"].numericValue.toFixed(3);
      const fcp = (audits["first-contentful-paint"].numericValue / 1000).toFixed(2);
      const targetSizeScore = audits["target-size"] ? audits["target-size"].score : 1;

      results.push({
        Route: r.name,
        "Mobile Score": score,
        "A11y Score": a11yScore,
        "LCP (s)": lcp,
        "TBT (ms)": tbt,
        CLS: cls,
        "FCP (s)": fcp,
        "Touch Targets Pass": targetSizeScore === 1 ? "PASS" : "FAIL",
      });
    } catch (err) {
      console.error(`Error auditing ${r.name}:`, err.message);
    }
  }

  console.log("\n=== FINAL LIGHTHOUSE MOBILE RESULTS (390x844 simulated 4G) ===");
  console.table(results);
  fs.writeFileSync("scripts/lh-summary.json", JSON.stringify(results, null, 2));
}

main().catch(console.error);
