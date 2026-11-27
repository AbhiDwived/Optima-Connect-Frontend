import { NextResponse } from "next/server";
import { submitToIndexNow, submitAllSiteUrlsToIndexNow } from "@/app/lib/indexNow";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const urls = body?.urls;

    if (Array.isArray(urls) && urls.length > 0) {
      const result = await submitToIndexNow(urls);
      return NextResponse.json(result, { status: result.success ? 200 : 500 });
    }

    const result = await submitAllSiteUrlsToIndexNow();
    return NextResponse.json(result, { status: result.success ? 200 : 500 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const result = await submitAllSiteUrlsToIndexNow();
    return NextResponse.json(result, { status: result.success ? 200 : 500 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
