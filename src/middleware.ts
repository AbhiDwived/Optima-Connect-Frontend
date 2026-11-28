import { NextRequest, NextResponse } from "next/server";
import { REDIRECT_MAP } from "@/lib/redirects/urlRedirects";

const BYPASS_COOKIE = "maintenance_bypass";
const CSP_REPORT_GROUP = "csp-endpoint";

const MAINTENANCE_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex" />
<title>Down for Maintenance | Optima Connect</title>
<style>
  body { margin:0; font-family: system-ui, sans-serif; background:#f8f8f8; color:#1f2937;
         display:flex; align-items:center; justify-content:center; height:100vh; text-align:center; }
  .card { padding: 2rem; max-width: 32rem; }
  h1 { font-size: 1.75rem; margin-bottom: 0.5rem; }
  p { color: #6b7280; }
</style>
</head>
<body>
  <div class="card">
    <h1>We'll be back shortly</h1>
    <p>Optima Connect is undergoing scheduled maintenance. Please check back soon.</p>
  </div>
</body>
</html>`;

function generateNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function buildCsp(nonce: string, origin: string): string {
  const configuredApiOrigin = (() => {
    try {
      const configuredUrl = process.env.NEXT_PUBLIC_API_URL || process.env.API_URL;
      return configuredUrl ? new URL(configuredUrl).origin : "";
    } catch {
      return "";
    }
  })();

  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://accounts.google.com https://smartgw.juspay.in https://*.juspay.in https://cdnjs.cloudflare.com https://cdn.jsdelivr.net https://static.cloudflareinsights.com",
    "script-src-elem 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://accounts.google.com https://smartgw.juspay.in https://*.juspay.in https://cdnjs.cloudflare.com https://cdn.jsdelivr.net https://static.cloudflareinsights.com",
    "style-src 'self' 'unsafe-inline' https:",
    "img-src 'self' data: blob: https: http:",
    "font-src 'self' data: https:",
    [
      "connect-src 'self' https: wss:",
      configuredApiOrigin,
      "https://www.google-analytics.com https://analytics.google.com https://stats.g.doubleclick.net https://api.juspay.in https://*.juspay.in https://*.hdfcbank.com https://cloudflareinsights.com",
      process.env.NODE_ENV === "production"
        ? ""
        : "http://localhost:5000 http://127.0.0.1:5000",
    ].filter(Boolean).join(" "),
    "frame-ancestors 'self'",
    "frame-src 'self' https://accounts.google.com https://smartgw.juspay.in https://*.juspay.in https://*.hdfcbank.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://api.optimaconnect.in https://api.juspay.in https://*.hdfcbank.com",
    `report-uri ${origin}/api/csp-report`,
    `report-to ${CSP_REPORT_GROUP}`,
  ].join("; ");
}

function reportToHeader(origin: string): string {
  return JSON.stringify({
    group: CSP_REPORT_GROUP,
    max_age: 10886400,
    endpoints: [{ url: `${origin}/api/csp-report` }],
  });
}

function getPublicOrigin(request: NextRequest): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    try {
      const parsed = new URL(process.env.NEXT_PUBLIC_SITE_URL);
      if (parsed.origin && !parsed.origin.includes("localhost") && !parsed.origin.includes("127.0.0.1")) {
        return parsed.origin;
      }
    } catch {}
  }
  const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
  const forwardedHost = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (forwardedHost && !forwardedHost.includes("localhost") && !forwardedHost.includes("127.0.0.1")) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  return request.nextUrl.origin;
}

export function middleware(request: NextRequest) {
  const nonce = generateNonce();
  const origin = getPublicOrigin(request);
  const csp = buildCsp(nonce, origin);
  const reportTo = reportToHeader(origin);

  const applySecurityHeaders = (response: NextResponse) => {
    response.headers.set("Content-Security-Policy", csp);
    response.headers.set("Report-To", reportTo);
    response.headers.set("x-nonce", nonce);

    // FIX 1: Enforce ig_sid session cookie as HttpOnly + Secure + SameSite=Lax (anti-XSS hijacking)
    const existingSid = request.cookies.get("ig_sid")?.value;
    const sidValue = existingSid && existingSid.length >= 8 ? existingSid : crypto.randomUUID();
    const isHttps = proto === "https" || request.nextUrl.protocol === "https:" || process.env.NODE_ENV === "production";
    response.cookies.set("ig_sid", sidValue, {
      httpOnly: true,
      secure: isHttps,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30, // 30 days
    });

    return response;
  };

  const { pathname } = request.nextUrl;

  // 1. Return 410 Gone for garbage base64 bot/crawler URLs ending with == or %3D%3D
  let decodedPath = pathname;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {}
  if (
    decodedPath.endsWith("==") ||
    decodedPath.endsWith("%3D%3D") ||
    pathname.endsWith("==") ||
    pathname.endsWith("%3D%3D") ||
    /[a-zA-Z0-9+/]{10,}(?:==|%3D%3D)$/i.test(pathname)
  ) {
    return applySecurityHeaders(
      new NextResponse("Gone", {
        status: 410,
        headers: {
          "X-Robots-Tag": "noindex, nofollow",
          "Content-Type": "text/plain; charset=utf-8",
        },
      })
    );
  }

  // 2. Redirect malformed product slugs with slashes like /product/insulated-spade-/-fork-terminals
  if (pathname.startsWith("/product/")) {
    const slugPart = pathname.slice(9);
    if (slugPart.includes("/")) {
      const cleanSlug = slugPart
        .split("/")
        .map((s) => s.replace(/^-+|-+$/g, ""))
        .filter(Boolean)
        .join("-")
        .replace(/-+/g, "-");
      if (cleanSlug) {
        const cleanUrl = new URL(`/product/${cleanSlug}`, request.url);
        cleanUrl.protocol = "https:";
        cleanUrl.hostname = "www.optimaconnect.in";
        cleanUrl.port = "";
        return NextResponse.redirect(cleanUrl, 301);
      }
    }
  }

  // 3. Single-Hop Canonical & Normalization Engine:
  // Evaluates Host (apex -> www), Protocol (http -> https), Casing (uppercase -> lowercase),
  // Trailing slash (strip /), Pagination (?page=1 -> strip), and Static Redirects in ONE SINGLE 301 HOP.
  const host = (request.headers.get("x-forwarded-host") || request.headers.get("host") || "").toLowerCase().split(":")[0];
  const proto = (request.headers.get("x-forwarded-proto") || request.nextUrl.protocol.replace(":", "")).toLowerCase();

  const isApex = host === "optimaconnect.in";
  const isHttp = proto === "http" && host.includes("optimaconnect.in");
  const isStaticOrApi =
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname === "/favicon.ico" ||
    pathname === "/robots.txt" ||
    pathname === "/manifest.json" ||
    pathname.startsWith("/.well-known") ||
    pathname.startsWith("/sitemap");

  if (!isStaticOrApi) {
    let decodedPathname = pathname;
    try {
      decodedPathname = decodeURIComponent(pathname);
    } catch {}

    const targetRedirect =
      REDIRECT_MAP[pathname] ||
      REDIRECT_MAP[pathname.toLowerCase()] ||
      REDIRECT_MAP[decodedPathname] ||
      REDIRECT_MAP[decodedPathname.toLowerCase()];

    // Test for unencoded uppercase characters only (ignoring %E2, %C3 hex escapes)
    const pathWithoutHex = pathname.replace(/%[0-9a-fA-F]{2}/g, "");
    const hasUppercase = /[A-Z]/.test(pathWithoutHex);
    const hasTrailingSlash = pathname.length > 1 && pathname.endsWith("/");

    const isPublicStorefront =
      !pathname.startsWith("/dashboard") &&
      !pathname.startsWith("/admin") &&
      !pathname.startsWith("/seller");
    const pageParam = request.nextUrl.searchParams.get("page");
    const hasPageOne =
      isPublicStorefront &&
      pageParam !== null &&
      (!Number.isInteger(Number(pageParam)) || Number(pageParam) <= 1);

    // /products?category=x on its own is the same list as /category/x, so send it there. When other
    // filters (brand, price, stock...) are combined with it, /products handles the combination.
    const FILTER_KEYS = ["brand", "minPrice", "maxPrice", "inStock", "featured", "newArrival", "q", "sort"];
    const isProductsWithCategory =
      pathname.toLowerCase() === "/products" &&
      request.nextUrl.searchParams.has("category") &&
      !FILTER_KEYS.some((k) => request.nextUrl.searchParams.has(k));
    // Same for a single brand on its own: /products?brand=x -> /brand/x
    const brandParam = (request.nextUrl.searchParams.get("brand") || "").trim();
    const isProductsWithOnlyBrand =
      pathname.toLowerCase() === "/products" &&
      !!brandParam &&
      !brandParam.includes(",") &&
      !request.nextUrl.searchParams.has("category") &&
      !FILTER_KEYS.filter((k) => k !== "brand").some((k) => request.nextUrl.searchParams.has(k));

    if (
      isApex ||
      isHttp ||
      targetRedirect ||
      hasUppercase ||
      hasTrailingSlash ||
      hasPageOne ||
      isProductsWithCategory ||
      isProductsWithOnlyBrand
    ) {
      const targetUrl = new URL(request.url);

      if (host.includes("optimaconnect.in") || isApex) {
        targetUrl.protocol = "https:";
        targetUrl.hostname = "www.optimaconnect.in";
        targetUrl.port = "";
      }

      if (isProductsWithOnlyBrand) {
        const pageNo = Number(request.nextUrl.searchParams.get("page") || "1");
        targetUrl.pathname = `/brand/${encodeURIComponent(brandParam.toLowerCase().replace(/\s+/g, "-"))}`;
        targetUrl.search = Number.isInteger(pageNo) && pageNo > 1 ? `?page=${pageNo}` : "";
      } else if (isProductsWithCategory) {
        const categorySlug = request.nextUrl.searchParams.get("category");
        const pageNo = Number(request.nextUrl.searchParams.get("page") || "1");
        targetUrl.pathname = `/category/${encodeURIComponent((categorySlug || "").trim())}`;
        targetUrl.search = Number.isInteger(pageNo) && pageNo > 1 ? `?page=${pageNo}` : "";
      } else if (targetRedirect) {
        targetUrl.pathname = targetRedirect;
        targetUrl.search = "";
      } else {
        let cleanPath = pathname;
        if (hasUppercase) {
          cleanPath = cleanPath.replace(/(%[0-9a-fA-F]{2})|([A-Z])/g, (m, hex, upper) =>
            hex ? hex : upper.toLowerCase()
          );
        }
        if (cleanPath.length > 1 && cleanPath.endsWith("/")) {
          cleanPath = cleanPath.replace(/\/+$/, "");
        }
        targetUrl.pathname = cleanPath;
      }

      if (hasPageOne) {
        targetUrl.searchParams.delete("page");
      }

      if (targetUrl.href !== request.url) {
        return NextResponse.redirect(targetUrl, 301);
      }
    }
  }

  if (process.env.MAINTENANCE_MODE !== "true") {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-nonce", nonce);
    return applySecurityHeaders(
      NextResponse.next({ request: { headers: requestHeaders } })
    );
  }

  const { searchParams } = request.nextUrl;

  const bypassToken = process.env.MAINTENANCE_BYPASS_TOKEN;
  const hasBypassCookie = Boolean(bypassToken) && request.cookies.get(BYPASS_COOKIE)?.value === bypassToken;
  const hasBypassParam = Boolean(bypassToken) && searchParams.get("bypass") === bypassToken;

  if (hasBypassCookie || hasBypassParam) {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-nonce", nonce);
    const response = NextResponse.next({ request: { headers: requestHeaders } });
    if (hasBypassParam) {
      response.cookies.set(BYPASS_COOKIE, bypassToken, {
        httpOnly: true,
        sameSite: "lax",
        maxAge: 60 * 60 * 12,
      });
    }
    return applySecurityHeaders(response);
  }

  if (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") ||
    pathname === "/favicon.ico" ||
    pathname === "/robots.txt" ||
    pathname === "/manifest.json" ||
    pathname.startsWith("/.well-known") ||
    pathname.startsWith("/sitemap")
  ) {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-nonce", nonce);
    return applySecurityHeaders(
      NextResponse.next({ request: { headers: requestHeaders } })
    );
  }

  return applySecurityHeaders(
    new NextResponse(MAINTENANCE_HTML, {
      status: 503,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Retry-After": "3600",
      },
    })
  );
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
