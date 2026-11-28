import { NextRequest, NextResponse } from 'next/server';
import { getProxyHeaders } from '@/lib/utils/proxyHelper';

export const dynamic = 'force-dynamic';

const API_URL = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const sessionId = body.sessionId || request.cookies.get('ig_sid')?.value;
    const enrichedBody = sessionId ? { ...body, sessionId } : body;

    const headers = getProxyHeaders(request, {
      'Content-Type': 'application/json',
    });

    const response = await fetch(`${API_URL}/inquiry`, {
      method: 'POST',
      headers,
      body: JSON.stringify(enrichedBody),
    });

    const data = await response.json();

    return NextResponse.json(data, { status: response.status });
  } catch (error: any) {
    console.error('Inquiry Proxy Error:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Internal server error',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const headers = getProxyHeaders(request, {
      'Content-Type': 'application/json',
    });

    const response = await fetch(`${API_URL}/inquiry`, {
      headers,
    });

    const data = await response.json();

    return NextResponse.json(data, { status: response.status });
  } catch (error: any) {
    console.error('Inquiry GET Proxy Error:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Internal server error',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}