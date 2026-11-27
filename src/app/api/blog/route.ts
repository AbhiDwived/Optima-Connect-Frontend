import { NextRequest, NextResponse } from "next/server";
import { getProxyHeaders } from "@/lib/utils/proxyHelper";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const category = searchParams.get("category");

    const query = new URLSearchParams();
    if (status) query.set("status", status);
    if (category) query.set("category", category);
    const qs = query.toString();

    const headers = getProxyHeaders(request, {
      "Content-Type": "application/json",
    });

    const response = await fetch(`${API_BASE_URL}/blog${qs ? `?${qs}` : ""}`, {
      method: "GET",
      headers,
      signal: AbortSignal.timeout(10000),
    });

    const data = await response.json();
    if (!response.ok) {
      return NextResponse.json({ success: false, message: data.message || "Failed to fetch blog posts" }, { status: response.status });
    }

    return NextResponse.json({ success: true, data: data.data || [] });
  } catch (error: any) {
    console.error("Blog API error:", error);
    return NextResponse.json({ success: false, message: "Failed to fetch blog posts" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const headers = getProxyHeaders(request, {
      "Content-Type": "application/json",
    });

    const response = await fetch(`${API_BASE_URL}/blog`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });

    const data = await response.json();
    if (!response.ok) {
      const fieldError = data?.errorMessages?.[0]?.message;
      const fieldPath = data?.errorMessages?.[0]?.path;
      const message = fieldPath ? `${fieldPath}: ${fieldError}` : fieldError || data?.message || "Failed to create blog post";
      return NextResponse.json({ success: false, message }, { status: response.status });
    }

    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Blog API error:", error);
    return NextResponse.json({ success: false, message: "Failed to create blog post" }, { status: 500 });
  }
}
