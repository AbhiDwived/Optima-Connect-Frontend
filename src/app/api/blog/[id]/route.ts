import { NextRequest, NextResponse } from "next/server";
import { getProxyHeaders } from "@/lib/utils/proxyHelper";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const headers = getProxyHeaders(request, {
      "Content-Type": "application/json",
    });

    const response = await fetch(`${API_BASE_URL}/blog/${id}`, {
      method: "PUT",
      headers,
      body: JSON.stringify(body),
    });

    const data = await response.json();
    if (!response.ok) {
      const fieldError = data?.errorMessages?.[0]?.message;
      const fieldPath = data?.errorMessages?.[0]?.path;
      const message = fieldPath ? `${fieldPath}: ${fieldError}` : fieldError || data?.message || "Failed to update blog post";
      return NextResponse.json({ success: false, message }, { status: response.status });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Blog update error:", error);
    return NextResponse.json({ success: false, message: "Failed to update blog post" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const headers = getProxyHeaders(request, {
      "Content-Type": "application/json",
    });

    const response = await fetch(`${API_BASE_URL}/blog/${id}`, {
      method: "DELETE",
      headers,
    });

    const data = await response.json();
    if (!response.ok) {
      return NextResponse.json({ success: false, message: data.message || "Failed to delete blog post" }, { status: response.status });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Blog delete error:", error);
    return NextResponse.json({ success: false, message: "Failed to delete blog post" }, { status: 500 });
  }
}
