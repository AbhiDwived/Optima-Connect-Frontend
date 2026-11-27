import { NextRequest, NextResponse } from 'next/server';
import { getProxyHeaders } from '@/lib/utils/proxyHelper';

export async function POST(request: NextRequest) {
  try {
    const { order_id } = await request.json();

    const headers = getProxyHeaders(request, {
      'Content-Type': 'application/json',
    });

    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/payment/verify`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        order_id,
      }),
    });

    const data = await response.json();

    return NextResponse.json(data, { status: response.status });
  } catch (error) {

    return NextResponse.json(
      { success: false, message: 'Payment verification failed' },
      { status: 500 }
    );
  }
}