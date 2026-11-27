import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);

  if (body) {
    console.warn("[csp-report]", JSON.stringify(body));
  }

  return new NextResponse(null, { status: 204 });
}
