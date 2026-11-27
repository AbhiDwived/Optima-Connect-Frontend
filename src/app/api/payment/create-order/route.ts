import { NextRequest, NextResponse } from 'next/server';
import { getProxyHeaders } from '@/lib/utils/proxyHelper';

export async function POST(request: NextRequest) {
  try {
    const { amount, currency, receipt, customer_id, additionalReceipts } = await request.json();

    const headers = getProxyHeaders(request, {
      'Content-Type': 'application/json',
    });

    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/payment/create-order`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        amount,
        currency,
        receipt,
        customer_id,
        additionalReceipts,
      }),
    });

    const data = await response.json();

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Failed to create order' },
      { status: 500 }
    );
  }
}