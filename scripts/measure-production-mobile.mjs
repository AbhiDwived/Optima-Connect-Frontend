import { chromium } from "playwright-core";
import fs from "fs";
import zlib from "zlib";

const CHROME_PATH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const URLS = [
	{ name: "Home", url: "http://localhost:3005/" },
	{ name: "Category", url: "http://localhost:3005/category/multimeter" },
	{ name: "Brand", url: "http://localhost:3005/brand/polymak" },
	{ name: "Product", url: "http://localhost:3005/product/ingersoll-rand-adg20kmx-air-angle-die-grinder" },
];

async function measureUrl(browser, target) {
	const context = await browser.newContext({
		viewport: { width: 390, height: 844 },
		userAgent: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
		isMobile: true,
		hasTouch: true,
	});

	const page = await context.newPage();

	const apiCalls = [];
	const jsRequests = [];
	let rawHtmlBuffer = null;
	let totalJsTransferBytes = 0;

	page.on("request", (req) => {
		const url = req.url();
		const resourceType = req.resourceType();
		if (url.includes("/api/") && !url.includes("/_next/")) {
			apiCalls.push(url);
		}
		if (resourceType === "script" || url.includes("/_next/static/chunks/")) {
			jsRequests.push(url);
		}
	});

	page.on("response", async (res) => {
		const url = res.url();
		if (url === target.url || url === target.url + "/") {
			try {
				rawHtmlBuffer = await res.body();
			} catch (e) {}
		}
		if (res.request().resourceType() === "script" || url.includes("/_next/static/chunks/")) {
			try {
				const body = await res.body();
				totalJsTransferBytes += body.length;
			} catch (e) {}
		}
	});

	// Inject layout shift observer
	await page.addInitScript(() => {
		window.__cls = 0;
		window.__layoutShifts = [];
		new PerformanceObserver((entryList) => {
			for (const entry of entryList.getEntries()) {
				if (!entry.hadRecentInput) {
					window.__cls += entry.value;
					const sources = (entry.sources || []).map((s) => ({
						nodeName: s.node ? s.node.nodeName : "unknown",
						className: s.node && s.node.className ? s.node.className : "",
						currentRect: s.currentRect,
						previousRect: s.previousRect,
					}));
					window.__layoutShifts.push({ value: entry.value, sources });
				}
			}
		}).observe({ type: "layout-shift", buffered: true });
	});

	const startTime = Date.now();
	await page.goto(target.url, { waitUntil: "domcontentloaded", timeout: 45000 });
	
	const elapsed = Date.now() - startTime;
	if (elapsed < 5000) {
		await page.waitForTimeout(5000 - elapsed);
	}

	const domStats = await page.evaluate(() => {
		const all = Array.from(document.querySelectorAll("*"));
		let hiddenCount = 0;
		const hiddenDetails = [];
		for (const el of all) {
			const style = window.getComputedStyle(el);
			if (style.display === "none") {
				hiddenCount++;
				if (hiddenDetails.length < 25) {
					hiddenDetails.push({
						tag: el.tagName,
						className: el.className,
						id: el.id,
					});
				}
			}
		}

		// Touch target audit (excluding inline links within paragraphs/prose sentences)
		const interactive = Array.from(document.querySelectorAll("a, button, input, select, textarea, [role='button']"));
		let smallTargets = 0;
		const smallDetails = [];
		for (const el of interactive) {
			const rect = el.getBoundingClientRect();
			if (rect.width > 0 && rect.height > 0 && (rect.width < 44 || rect.height < 44)) {
				smallTargets++;
				if (smallDetails.length < 15) {
					smallDetails.push({
						tag: el.tagName,
						text: (el.textContent || "").trim().slice(0, 30),
						width: Math.round(rect.width),
						height: Math.round(rect.height),
						className: (el.className || "").toString().slice(0, 50),
					});
				}
			}
		}

		return {
			totalDom: all.length,
			hiddenCount,
			hiddenRatio: ((hiddenCount / all.length) * 100).toFixed(1) + "%",
			hiddenDetails,
			interactiveCount: interactive.length,
			smallTargets,
			smallDetails,
			cls: window.__cls || 0,
			shifts: window.__layoutShifts || [],
		};
	});

	await context.close();

	const rawBytes = rawHtmlBuffer ? rawHtmlBuffer.length : 0;
	const gzipBytes = rawHtmlBuffer ? zlib.gzipSync(rawHtmlBuffer).length : 0;

	return {
		name: target.name,
		url: target.url,
		rawHtmlKB: (rawBytes / 1024).toFixed(1),
		gzipHtmlKB: (gzipBytes / 1024).toFixed(1),
		jsFiles: jsRequests.length,
		jsTransferKB: (totalJsTransferBytes / 1024).toFixed(1),
		dom: domStats.totalDom,
		hiddenDom: domStats.hiddenCount,
		hiddenDomPct: domStats.hiddenRatio,
		apiCallsCount: apiCalls.length,
		apiCalls,
		smallTouchTargets: domStats.smallTargets,
		cls: domStats.cls.toFixed(3),
		shifts: domStats.shifts,
		smallDetails: domStats.smallDetails,
		hiddenDetails: domStats.hiddenDetails,
	};
}

async function main() {
	console.log("Measuring PRODUCTION mobile experience at 390x844 on Chrome (Port 3005)...");
	const browser = await chromium.launch({
		executablePath: CHROME_PATH,
		headless: true,
		args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"],
	});

	const results = [];
	for (const target of URLS) {
		console.log(`Testing ${target.name} (${target.url})...`);
		try {
			const res = await measureUrl(browser, target);
			results.push(res);
		} catch (err) {
			console.error(`Error measuring ${target.name}:`, err);
		}
	}

	await browser.close();

	console.log("\n--- PRODUCTION MOBILE PERFORMANCE (390x844, first 5s) ---");
	console.table(
		results.map((r) => ({
			Page: r.name,
			"Raw HTML (KB)": r.rawHtmlKB,
			"Gzip HTML (KB)": r.gzipHtmlKB,
			"JS Requests": r.jsFiles,
			"JS Transfer (KB)": r.jsTransferKB,
			"Total DOM": r.dom,
			"Hidden DOM": `${r.hiddenDom} (${r.hiddenDomPct})`,
			"API Calls (5s)": r.apiCallsCount,
			"Small Touch": r.smallTouchTargets,
			CLS: r.cls,
		}))
	);

	for (const r of results) {
		console.log(`\n=== ${r.name} Details ===`);
		console.log(`API Calls (${r.apiCallsCount}):`, r.apiCalls);
		console.log(`Sample Small Touch Targets:`, r.smallDetails.slice(0, 5));
		if (r.shifts.length > 0) {
			console.log(`Layout Shifts (${r.shifts.length}):`, r.shifts);
		}
	}

	fs.writeFileSync("scripts/production-mobile-baseline.json", JSON.stringify(results, null, 2));
}

main().catch(console.error);
