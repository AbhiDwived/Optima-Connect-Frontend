import { NextRequest, NextResponse } from 'next/server';
import { getProxyHeaders } from '@/lib/utils/proxyHelper';

export async function GET(request: NextRequest) {
  try {
    const headers = getProxyHeaders(request, {
      'Content-Type': 'application/json'
    });

    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/return/admin`, {
      method: 'GET',
      headers,
    });

    const data = await response.json();

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Failed to fetch return requests' },
      { status: 500 }
    );
  }
}