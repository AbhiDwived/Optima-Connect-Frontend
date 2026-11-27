#!/usr/bin/env node
/**
 * DEV-P1-03 — Lint Quality Gate / Ratchet
 *
 * Usage: node scripts/check-lint-baseline.mjs
 *
 * How it works:
 *  1. Runs ESLint in JSON mode
 *  2. Compares current counts per rule against .lint-baseline.json
 *  3. Fails (exit 1) if ANY rule has MORE errors than the baseline allows
 *  4. Prints a congratulations message if any rule has FEWER errors (prompt
 *     to update the baseline and tighten the ratchet)
 */

import { execSync } from "child_process";
import { readFileSync, writeFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const BASELINE_PATH = resolve(ROOT, ".lint-baseline.json");
const REPORT_PATH = resolve(ROOT, "lint-report-ci.json");

console.log("🔍 Running ESLint...");
try {
  execSync(`npx eslint src --format json -o ${REPORT_PATH}`, {
    cwd: ROOT,
    stdio: ["ignore", "ignore", "ignore"],
  });
} catch {
  // ESLint exits with code 1 when there are lint errors — that's expected
}

const report = JSON.parse(readFileSync(REPORT_PATH, "utf8"));
const baseline = JSON.parse(readFileSync(BASELINE_PATH, "utf8"));

/** @type {{ [rule: string]: { errors: number; warnings: number } }} */
const current = {};
let totalCurrentErrors = 0;
let totalCurrentWarnings = 0;

for (const file of report) {
  totalCurrentErrors += file.errorCount;
  totalCurrentWarnings += file.warningCount;
  for (const msg of file.messages) {
    const rule = msg.ruleId || "other";
    if (!current[rule]) current[rule] = { errors: 0, warnings: 0 };
    if (msg.severity === 2) current[rule].errors++;
    else current[rule].warnings++;
  }
}

console.log(
  `\n📊 Current:  ${totalCurrentErrors} errors, ${totalCurrentWarnings} warnings`
);
console.log(
  `📏 Baseline: ${baseline.totalErrors} errors, ${baseline.totalWarnings} warnings\n`
);

let failed = false;
const improved = [];

// Check every rule that appears in baseline OR in current run
const allRules = new Set([
  ...Object.keys(baseline.rules),
  ...Object.keys(current),
]);

for (const rule of allRules) {
  const base = baseline.rules[rule] ?? { errors: 0, warnings: 0 };
  const now = current[rule] ?? { errors: 0, warnings: 0 };

  if (now.errors > base.errors) {
    console.error(
      `❌ REGRESSION [${rule}]: ${now.errors} errors > baseline ${base.errors} (+${now.errors - base.errors})`
    );
    failed = true;
  } else if (now.errors < base.errors) {
    improved.push({ rule, before: base.errors, after: now.errors });
  }

  if (now.warnings > base.warnings) {
    console.warn(
      `⚠️  NEW WARNINGS [${rule}]: ${now.warnings} warnings > baseline ${base.warnings} (+${now.warnings - base.warnings})`
    );
  }
}

if (improved.length > 0) {
  console.log("🎉 Rules improved since last baseline (tighten the ratchet!):");
  for (const { rule, before, after } of improved) {
    console.log(`   ✅ ${rule}: ${before} → ${after} errors (-${before - after})`);
  }
  console.log(
    "\n💡 Run: node scripts/check-lint-baseline.mjs --update to update the baseline.\n"
  );
}

// --update flag: auto-tighten baseline to current counts
if (process.argv.includes("--update")) {
  const newBaseline = {
    ...baseline,
    savedAt: new Date().toISOString().split("T")[0],
    totalErrors: totalCurrentErrors,
    totalWarnings: totalCurrentWarnings,
    rules: {},
  };
  for (const rule of allRules) {
    const now = current[rule] ?? { errors: 0, warnings: 0 };
    newBaseline.rules[rule] = now;
  }
  writeFileSync(BASELINE_PATH, JSON.stringify(newBaseline, null, 2) + "\n");
  console.log("✅ Baseline updated to current counts.");
  process.exit(0);
}

if (failed) {
  console.error(
    "\n🚫 Lint quality gate FAILED. Fix the regressions above before merging.\n"
  );
  process.exit(1);
} else {
  console.log("✅ Lint quality gate PASSED. No new lint regressions.\n");
  process.exit(0);
}
