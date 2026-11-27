import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";

const REVALIDATION_SECRET =
  process.env.REVALIDATION_SECRET || "optima-connect-revalidate-secret-2026";
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.optimaconnect.in").replace(/\/+$/, "");

/**
 * Purges URLs from Cloudflare cache using the Cloudflare Zone Purge API.
 * Accepts up to 30 URLs per batch, or { purge_everything: true } for full-zone cache clearing.
 */
async function purgeCloudflareUrls(
  paths: string[],
  purgeEverything = false
): Promise<{ success: boolean; error?: string; count: number }> {
  const zoneId = process.env.CF_ZONE_ID;
  const token = process.env.CF_API_TOKEN;

  if (!zoneId || !token) {
    console.log("[Revalidate] Cloudflare purge skipped: CF_ZONE_ID or CF_API_TOKEN not configured in environment.");
    return { success: false, error: "CF credentials missing", count: 0 };
  }

  const absoluteUrls = Array.from(
    new Set(
      paths.map((p) => {
        const cleanPath = p.startsWith("/") ? p : `/${p}`;
        return `${SITE_URL}${cleanPath}`;
      })
    )
  ).slice(0, 30);

  if (!purgeEverything && absoluteUrls.length === 0) {
    return { success: true, count: 0 };
  }

  const body = purgeEverything
    ? { purge_everything: true }
    : { files: absoluteUrls };

  try {
    const res = await fetch(`https://api.cloudflare.com/client/v4/zones/${zoneId}/purge_cache`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const json = await res.json().catch(() => ({}));
    const timestamp = new Date().toISOString();

    if (!res.ok || !json.success) {
      console.error(`[Cloudflare Purge FAIL] [${timestamp}] Status: ${res.status}`, json.errors ?? json);
      return { success: false, error: JSON.stringify(json.errors || res.statusText), count: purgeEverything ? -1 : absoluteUrls.length };
    }

    console.log(
      `[Cloudflare Purge OK] [${timestamp}] Successfully purged:`,
      purgeEverything ? "PURGE_EVERYTHING" : absoluteUrls
    );
    return { success: true, count: purgeEverything ? -1 : absoluteUrls.length };
  } catch (err: any) {
    console.error("[Cloudflare Purge ERROR]", err?.message || err);
    return { success: false, error: err?.message, count: 0 };
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const authHeader = req.headers.get("authorization");
    const bearerSecret = authHeader?.replace(/^Bearer\s+/i, "");
    const providedSecret =
      body.secret || req.nextUrl.searchParams.get("secret") || bearerSecret;

    if (!providedSecret || providedSecret !== REVALIDATION_SECRET) {
      return NextResponse.json(
        { success: false, message: "Invalid or missing revalidation secret token" },
        { status: 401 }
      );
    }

    const purgeEverything =
      body.purgeEverything === true ||
      req.nextUrl.searchParams.get("purgeEverything") === "true";

    const paths: string[] = [];
    if (typeof body.path === "string" && body.path.trim()) {
      paths.push(body.path.trim());
    }
    if (Array.isArray(body.paths)) {
      for (const p of body.paths) {
        if (typeof p === "string" && p.trim()) paths.push(p.trim());
      }
    }
    const queryPath = req.nextUrl.searchParams.get("path");
    if (queryPath && queryPath.trim()) {
      paths.push(queryPath.trim());
    }

    const tags: string[] = [];
    if (typeof body.tag === "string" && body.tag.trim()) {
      tags.push(body.tag.trim());
    }
    if (Array.isArray(body.tags)) {
      for (const t of body.tags) {
        if (typeof t === "string" && t.trim()) tags.push(t.trim());
      }
    }

    const uniquePaths = Array.from(new Set(paths));
    const uniqueTags = Array.from(new Set(tags));

    if (!purgeEverything && uniquePaths.length === 0 && uniqueTags.length === 0) {
      return NextResponse.json(
        { success: false, message: "At least one path, tag, or purgeEverything must be provided for revalidation" },
        { status: 400 }
      );
    }

    const timestamp = new Date().toISOString();

    if (purgeEverything) {
      try {
        revalidatePath("/", "layout");
        console.log(`[On-Demand Revalidation] [${timestamp}] Executed full layout revalidatePath('/', 'layout')`);
      } catch (err) {
        console.warn(`[Revalidate Layout Warn] Failed revalidatePath('/', 'layout'):`, err);
      }
    }

    for (const p of uniquePaths) {
      try {
        revalidatePath(p);
        revalidatePath(p, "page");
      } catch (err) {
        console.warn(`[Revalidate Path Warn] Failed revalidatePath(${p}):`, err);
      }
    }

    for (const t of uniqueTags) {
      try {
        revalidateTag(t);
      } catch (err) {
        console.warn(`[Revalidate Tag Warn] Failed revalidateTag(${t}):`, err);
      }
    }

    console.log(
      `[On-Demand Revalidation] [${timestamp}] Revalidated ${uniquePaths.length} path(s), ${uniqueTags.length} tag(s), purgeEverything: ${purgeEverything}:`,
      { paths: uniquePaths, tags: uniqueTags }
    );

    const cfResult = await purgeCloudflareUrls(uniquePaths, purgeEverything);

    return NextResponse.json({
      success: true,
      timestamp,
      purgeEverything,
      revalidatedPaths: uniquePaths,
      revalidatedTags: uniqueTags,
      cloudflare: cfResult,
    });
  } catch (err: any) {
    console.error("[Revalidate API Error]", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Internal server error during revalidation" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  // Support GET ?secret=...&path=... for simple health/manual checks
  return POST(req);
}
