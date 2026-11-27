import { chromium } from "playwright-core";
import fs from "fs";

const CHROME_PATH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const URLS = [
	{ name: "Home", url: "http://localhost:3000/" },
	{ name: "Category", url: "http://localhost:3000/category/multimeter" },
	{ name: "Brand", url: "http://localhost:3000/brand/polymak" },
	{ name: "Product", url: "http://localhost:3000/product/ingersoll-rand-adg20kmx-air-angle-die-grinder" },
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
	let rawHtmlBytes = 0;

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
		if (res.url() === target.url || res.url() === target.url + "/") {
			try {
				const body = await res.body();
				rawHtmlBytes = body.length;
			} catch (e) {
				// ignore
			}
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
	
	// Wait until 5 seconds total have elapsed from navigation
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

		// Touch target audit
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

	return {
		name: target.name,
		url: target.url,
		rawHtmlKB: (rawHtmlBytes / 1024).toFixed(1),
		jsFiles: jsRequests.length,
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
	console.log("Measuring mobile experience at 390x844 on Chrome...");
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

	console.log("\n--- MOBILE PERFORMANCE BASELINE (390x844, first 5s) ---");
	console.table(
		results.map((r) => ({
			Page: r.name,
			"Raw HTML (KB)": r.rawHtmlKB,
			"JS Requests": r.jsFiles,
			"Total DOM": r.dom,
			"Hidden DOM": `${r.hiddenDom} (${r.hiddenDomPct})`,
			"API Calls (5s)": r.apiCallsCount,
			"Small Touch (<44px)": r.smallTouchTargets,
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

	fs.writeFileSync("scripts/mobile-baseline.json", JSON.stringify(results, null, 2));
}

main().catch(console.error);
