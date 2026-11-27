// Runs Lighthouse against a list of URLs and reports the 5 Core Web Vitals
// style metrics: FCP, LCP, TBT, CLS, Speed Index.
//
// Usage:
//   node scripts/perf-audit.mjs
//   node scripts/perf-audit.mjs --urls=scripts/perf-urls.json --preset=mobile --runs=3
//   node scripts/perf-audit.mjs --base=https://staging.optimaconnect.in
//
// Config file (default scripts/perf-urls.json):
//   { "base": "https://www.optimaconnect.in", "urls": ["/", "/products", ...] }
//   Entries starting with http(s) are used as-is; others are prefixed with "base".

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import lighthouse from "lighthouse";
import * as chromeLauncher from "chrome-launcher";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function parseArgs(argv) {
	const args = {};
	for (const raw of argv) {
		const m = raw.match(/^--([^=]+)=(.*)$/);
		if (m) args[m[1]] = m[2];
	}
	return args;
}

const args = parseArgs(process.argv.slice(2));
const configPath = path.resolve(process.cwd(), args.urls || "scripts/perf-urls.json");
const preset = args.preset === "desktop" ? "desktop" : "mobile";
const runsPerUrl = Math.max(1, parseInt(args.runs || "1", 10));
const outDir = path.resolve(process.cwd(), args.out || "scripts/perf-results");

if (!fs.existsSync(configPath)) {
	console.error(`Config file not found: ${configPath}`);
	process.exit(1);
}

const config = JSON.parse(fs.readFileSync(configPath, "utf-8"));
const base = (args.base || config.base || "").replace(/\/$/, "");
const targets = (config.urls || []).map((u) => (/^https?:\/\//.test(u) ? u : `${base}${u}`));

if (targets.length === 0) {
	console.error("No URLs found in config.");
	process.exit(1);
}

const METRICS = [
	{ id: "first-contentful-paint", label: "FCP (s)", unit: "s" },
	{ id: "largest-contentful-paint", label: "LCP (s)", unit: "s" },
	{ id: "total-blocking-time", label: "TBT (ms)", unit: "ms" },
	{ id: "cumulative-layout-shift", label: "CLS", unit: "" },
	{ id: "speed-index", label: "Speed Index (s)", unit: "s" },
];

const LH_FLAGS = { logLevel: "silent", output: "json", onlyCategories: ["performance", "accessibility", "best-practices", "seo"] };

// throttlingMethod: "devtools" applies real, live throttling and measures
// what actually happens. The default "simulate" (Lantern) instead runs the
// page at full speed and then *estimates* throttled timing from the
// resulting resource graph.
const LH_CONFIG =
	preset === "desktop"
		? {
				extends: "lighthouse:default",
				settings: {
					formFactor: "desktop",
					screenEmulation: { disabled: true },
					throttlingMethod: "devtools",
					throttling: {
						rttMs: 40,
						throughputKbps: 10240,
						cpuSlowdownMultiplier: 1,
						requestLatencyMs: 0,
						downloadThroughputKbps: 0,
						uploadThroughputKbps: 0,
					},
				},
			}
		: {
				extends: "lighthouse:default",
				settings: { formFactor: "mobile", throttlingMethod: "devtools" },
			};

function median(values) {
	const sorted = [...values].sort((a, b) => a - b);
	const mid = Math.floor(sorted.length / 2);
	return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function fmt(metricId, value) {
	if (value == null) return "n/a";
	if (metricId === "cumulative-layout-shift") return value.toFixed(3);
	if (metricId === "total-blocking-time") return Math.round(value).toString();
	return (value / 1000).toFixed(2);
}

const CATEGORY_IDS = ["performance", "accessibility", "best-practices", "seo"];

// Audits whose score is < 1 (not passing) in any scored category, across
// this run's categories. Excludes manual/notApplicable/informative audits.
function collectFailedAudits(lhr) {
	const failed = [];
	for (const catId of CATEGORY_IDS) {
		const category = lhr.categories[catId];
		if (!category) continue;
		for (const ref of category.auditRefs) {
			const audit = lhr.audits[ref.id];
			if (!audit || audit.score === null) continue;
			if (audit.scoreDisplayMode === "manual" || audit.scoreDisplayMode === "notApplicable") continue;
			if (audit.score < 1) {
				failed.push({
					category: catId,
					id: audit.id,
					title: audit.title,
					score: audit.score,
					displayValue: audit.displayValue || null,
				});
			}
		}
	}
	return failed;
}

async function auditOnce(chrome, url, { runIndex, fullReportDir, urlSlug }) {
	const runnerResult = await lighthouse(url, { ...LH_FLAGS, port: chrome.port }, LH_CONFIG);
	const lhr = runnerResult.lhr;
	const result = {
		url,
		performance: lhr.categories.performance?.score != null ? Math.round(lhr.categories.performance.score * 100) : null,
		accessibility: lhr.categories.accessibility?.score != null ? Math.round(lhr.categories.accessibility.score * 100) : null,
		bestPractices: lhr.categories["best-practices"]?.score != null ? Math.round(lhr.categories["best-practices"].score * 100) : null,
		seo: lhr.categories.seo?.score != null ? Math.round(lhr.categories.seo.score * 100) : null,
		failedAudits: collectFailedAudits(lhr),
	};
	for (const m of METRICS) {
		result[m.id] = lhr.audits[m.id]?.numericValue ?? null;
	}

	fs.mkdirSync(fullReportDir, { recursive: true });
	fs.writeFileSync(path.join(fullReportDir, `${urlSlug}-run${runIndex + 1}.json`), JSON.stringify(lhr, null, 2));

	return result;
}

async function auditUrl(url, fullReportDir) {
	const urlSlug = url.replace(/^https?:\/\//, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "") || "root";
	const runs = [];
	for (let i = 0; i < runsPerUrl; i++) {
		const chrome = await chromeLauncher.launch({
			chromeFlags: ["--headless=new", "--no-sandbox", "--disable-gpu"],
		});
		try {
			runs.push(await auditOnce(chrome, url, { runIndex: i, fullReportDir, urlSlug }));
		} catch (err) {
			console.error(`  run ${i + 1} failed for ${url}: ${err.message}`);
		} finally {
			await chrome.kill();
		}
	}
	if (runs.length === 0) return { url, error: "all runs failed" };

	// Failed audits that showed up in every run are the reliable signal;
	// one-off flakes in a subset of runs are noted separately.
	const failedIdCounts = new Map();
	for (const run of runs) {
		for (const f of run.failedAudits) {
			const key = `${f.category}:${f.id}`;
			if (!failedIdCounts.has(key)) failedIdCounts.set(key, { ...f, count: 0 });
			failedIdCounts.get(key).count += 1;
		}
	}
	const failedAudits = [...failedIdCounts.values()].map((f) => ({
		...f,
		consistent: f.count === runs.length,
	}));

	const aggregated = {
		url,
		performance: median(runs.map((r) => r.performance).filter((v) => v != null)),
		accessibility: median(runs.map((r) => r.accessibility).filter((v) => v != null)),
		bestPractices: median(runs.map((r) => r.bestPractices).filter((v) => v != null)),
		seo: median(runs.map((r) => r.seo).filter((v) => v != null)),
		failedAudits,
	};
	for (const m of METRICS) {
		aggregated[m.id] = median(runs.map((r) => r[m.id]).filter((v) => v != null));
	}
	return aggregated;
}

async function main() {
	console.log(`Preset: ${preset} | Runs per URL: ${runsPerUrl} | Targets: ${targets.length}\n`);

	const stamp = new Date().toISOString().replace(/[:.]/g, "-");
	const fullReportDir = path.join(outDir, `full-${preset}-${stamp}`);

	const results = [];
	for (const url of targets) {
		process.stdout.write(`Auditing ${url} ... `);
		const result = await auditUrl(url, fullReportDir);
		results.push(result);
		console.log(result.error ? `FAILED (${result.error})` : "done");
		if (result.failedAudits?.length) {
			for (const f of result.failedAudits) {
				const flakiness = f.consistent ? "" : ` (${f.count}/${runsPerUrl} runs)`;
				console.log(`    [${f.category}] ${f.id}: ${f.title}${f.displayValue ? ` — ${f.displayValue}` : ""}${flakiness}`);
			}
		}
	}

	const rows = results.map((r) => {
		if (r.error) {
			return { URL: r.url, Error: r.error };
		}
		const row = {
			URL: r.url,
			Perf: r.performance != null ? r.performance : "n/a",
			A11y: r.accessibility != null ? r.accessibility : "n/a",
			"Best Practices": r.bestPractices != null ? r.bestPractices : "n/a",
			SEO: r.seo != null ? r.seo : "n/a",
		};
		for (const m of METRICS) row[m.label] = fmt(m.id, r[m.id]);
		return row;
	});
	console.table(rows);

	fs.mkdirSync(outDir, { recursive: true });
	const jsonPath = path.join(outDir, `perf-${preset}-${stamp}.json`);
	const csvPath = path.join(outDir, `perf-${preset}-${stamp}.csv`);

	fs.writeFileSync(jsonPath, JSON.stringify(results, null, 2));

	const csvHeader = ["URL", "Performance", "Accessibility", "Best Practices", "SEO", ...METRICS.map((m) => m.label)].join(",");
	const csvBody = results
		.map((r) => {
			if (r.error) return `"${r.url}",ERROR,,,,,,,`;
			return [
				`"${r.url}"`,
				r.performance ?? "",
				r.accessibility ?? "",
				r.bestPractices ?? "",
				r.seo ?? "",
				...METRICS.map((m) => fmt(m.id, r[m.id])),
			].join(",");
		})
		.join("\n");
	fs.writeFileSync(csvPath, `${csvHeader}\n${csvBody}\n`);

	console.log(`\nSaved: ${jsonPath}\nSaved: ${csvPath}`);
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
