import { NextRequest, NextResponse } from "next/server";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    
    const url = type ? `${API_BASE_URL}/banner/active?type=${type}` : `${API_BASE_URL}/banner/active`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(10000), 
      next: { revalidate: 300 } 
    });

    if (!response.ok) {
      console.error(`Backend server error (status: ${response.status})`);
      return NextResponse.json(
        { success: false, message: `Service temporarily unavailable (${response.status})` },
        { status: response.status === 502 || response.status === 503 ? 503 : response.status }
      );
    }

    const data = await response.json();
    
    return NextResponse.json(
      { success: true, data: data.data || [] },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600'
        }
      }
    );
  } catch (error: any) {
    if (error.name === 'TimeoutError') {
      console.error('Active banner API timeout');
      return NextResponse.json({ success: false, message: "Request timeout" }, { status: 504 });
    }
    console.error('Active banner API error:', error);
    return NextResponse.json({ success: false, message: "Failed to fetch active banner" }, { status: 500 });
  }
}