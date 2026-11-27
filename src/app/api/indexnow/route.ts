import { NextResponse } from "next/server";
import { SITE_URL } from "@/app/lib/sitemapUtils";

const INDEXNOW_KEY = "f83b1a29c4e74391abf4e7c102a83e09";
const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const urls: string[] = Array.isArray(body.urls)
      ? body.urls
      : body.url
      ? [body.url]
      : [];

    if (!urls.length) {
      return NextResponse.json(
        { success: false, message: "No URLs provided to submit" },
        { status: 400 }
      );
    }

    const host = new URL(SITE_URL).hostname;

    const payload = {
      host,
      key: INDEXNOW_KEY,
      keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`,
      urlList: urls,
    };

    const response = await fetch(INDEXNOW_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=utf-8",
      },
      body: JSON.stringify(payload),
    });

    if (response.ok || response.status === 200 || response.status === 202) {
      return NextResponse.json({
        success: true,
        message: `Successfully submitted ${urls.length} URL(s) to IndexNow`,
        submittedCount: urls.length,
      });
    }

    const responseText = await response.text();
    return NextResponse.json(
      {
        success: false,
        status: response.status,
        message: "IndexNow submission failed",
        error: responseText,
      },
      { status: response.status }
    );
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        message: "Internal server error during IndexNow submission",
        error: error?.message || "Unknown error",
      },
      { status: 500 }
    );
  }
}
