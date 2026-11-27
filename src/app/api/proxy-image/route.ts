import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";

export const dynamic = "force-dynamic";

// Global in-memory cache for processed base64 images to make subsequent exports instant
const memoryImageCache = new Map<string, { base64: string; extension: "png" }>();

/**
 * Helper to fetch a single image URL and convert it to a base64 PNG buffer.
 * Automatically resizes to max 160x160 with contain fit for optimal Excel file size and crisp rendering.
 */
async function processImageUrl(
  rawUrl: string
): Promise<{ base64: string; extension: "png" } | null> {
  if (!rawUrl || typeof rawUrl !== "string") return null;

  let url = rawUrl.trim();
  if (!url) return null;

  // Check in-memory cache first
  if (memoryImageCache.has(url)) {
    return memoryImageCache.get(url)!;
  }

  if (url.startsWith("//")) {
    url = `https:${url}`;
  }

  // If already base64 data URL
  if (url.startsWith("data:image/")) {
    const parts = url.split(",");
    if (parts.length > 1) {
      const res = { base64: parts[1], extension: "png" as const };
      memoryImageCache.set(url, res);
      return res;
    }
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);

    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "OptimaConnect-Exporter/1.0",
        Accept: "image/*,*/*;q=0.8",
      },
    });

    clearTimeout(timeout);

    if (!response.ok) {
      return null;
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (!buffer || buffer.length === 0) {
      return null;
    }

    // Process with sharp: resize inside 160x160 square with contain fit & pure white background
    const processedBuffer = await sharp(buffer)
      .resize(160, 160, {
        fit: "contain",
        background: { r: 255, g: 255, b: 255, alpha: 1 },
      })
      .png({ quality: 85, compressionLevel: 6 })
      .toBuffer();

    const result = {
      base64: processedBuffer.toString("base64"),
      extension: "png" as const,
    };

    memoryImageCache.set(url, result);
    return result;
  } catch (err) {
    console.warn(`[proxy-image] Failed to fetch or process: ${url}`, err);
    return null;
  }
}

// POST: Batch process image URLs concurrently
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const urls: string[] = Array.isArray(body?.urls) ? body.urls : [];

    if (urls.length === 0) {
      return NextResponse.json({ success: true, data: {} });
    }

    // Deduplicate URLs
    const uniqueUrls = Array.from(new Set(urls.filter((u) => typeof u === "string" && u.trim().length > 0)));

    // Process all images concurrently with Promise.all for maximum speed
    const results = await Promise.all(
      uniqueUrls.map(async (u) => {
        const res = await processImageUrl(u);
        return [u, res] as const;
      })
    );

    const data: Record<string, { base64: string; extension: "png" } | null> = {};
    for (const [u, res] of results) {
      data[u] = res;
    }

    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}

// GET: Single image URL processing
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const url = searchParams.get("url");

    if (!url) {
      return NextResponse.json({ success: false, message: "Missing url parameter" }, { status: 400 });
    }

    const result = await processImageUrl(url);
    if (!result) {
      return NextResponse.json({ success: false, message: "Could not fetch image" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: result });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
