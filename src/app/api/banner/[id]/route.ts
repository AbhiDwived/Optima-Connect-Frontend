import { NextRequest, NextResponse } from "next/server";
import { getProxyHeaders } from "@/lib/utils/proxyHelper";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const headers = getProxyHeaders(request, {
      'Content-Type': 'application/json',
    });

    const response = await fetch(`${API_BASE_URL}/banner/${id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`;
      try {
        const errorJson = await response.json();
        errorMessage = errorJson.message || errorMessage;
      } catch {}
      return NextResponse.json({ success: false, message: errorMessage }, { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Banner update error:', error);
    return NextResponse.json({ success: false, message: error?.message || "Failed to update banner" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const headers = getProxyHeaders(request, {
      'Content-Type': 'application/json',
    });

    const response = await fetch(`${API_BASE_URL}/banner/${id}/toggle`, {
      method: 'PATCH',
      headers,
    });

    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`;
      try {
        const errorJson = await response.json();
        errorMessage = errorJson.message || errorMessage;
      } catch {}
      return NextResponse.json({ success: false, message: errorMessage }, { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Banner toggle error:', error);
    return NextResponse.json({ success: false, message: error?.message || "Failed to toggle banner status" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const headers = getProxyHeaders(request, {
      'Content-Type': 'application/json',
    });

    const response = await fetch(`${API_BASE_URL}/banner/${id}`, {
      method: 'DELETE',
      headers,
    });

    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`;
      try {
        const errorJson = await response.json();
        errorMessage = errorJson.message || errorMessage;
      } catch {}
      return NextResponse.json({ success: false, message: errorMessage }, { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Banner delete error:', error);
    return NextResponse.json({ success: false, message: error?.message || "Failed to delete banner" }, { status: 500 });
  }
}