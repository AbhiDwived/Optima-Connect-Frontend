import { NextRequest, NextResponse } from "next/server";
import { getProxyHeaders } from "@/lib/utils/proxyHelper";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    
    const url = type ? `${API_BASE_URL}/banner?type=${type}` : `${API_BASE_URL}/banner`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(10000), 
    });

    if (!response.ok) {
      console.error(`Backend server error (status: ${response.status})`);
      return NextResponse.json(
        { success: false, message: `Service temporarily unavailable (${response.status})` },
        { status: response.status === 502 || response.status === 503 ? 503 : response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json({ success: true, data: data.data || [] });
  } catch (error: any) {
    if (error.name === 'TimeoutError') {
      console.error('Banner API timeout');
      return NextResponse.json({ success: false, message: "Request timeout" }, { status: 504 });
    }
    console.error('Banner API error:', error);
    return NextResponse.json({ success: false, message: "Failed to fetch banners" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const headers = getProxyHeaders(request, {
      'Content-Type': 'application/json',
    });

    const body = await request.json();

    const response = await fetch(`${API_BASE_URL}/banner`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000), 
    });
    
    if (!response.ok) {
      if (response.status === 502) {
        return NextResponse.json({ success: false, message: "Service temporarily unavailable" }, { status: 503 });
      }
      let errorMessage = `Request failed with status ${response.status}`;
      try {
        const errorJson = await response.json();
        const fieldError = errorJson?.errorMessages?.[0]?.message;
        const fieldPath = errorJson?.errorMessages?.[0]?.path;
        errorMessage = fieldPath
          ? `${fieldPath}: ${fieldError}`
          : fieldError || errorJson?.message || errorMessage;
      } catch {
        errorMessage = await response.text() || errorMessage;
      }
      console.error('Backend error:', errorMessage);
      return NextResponse.json({ success: false, message: errorMessage }, { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    if (error.name === 'TimeoutError') {
      console.error('Banner API timeout');
      return NextResponse.json({ success: false, message: "Request timeout" }, { status: 504 });
    }
    console.error('Frontend API error:', error);
    return NextResponse.json({ success: false, message: `Frontend error: ${error?.message || 'Unknown error'}` }, { status: 500 });
  }
}