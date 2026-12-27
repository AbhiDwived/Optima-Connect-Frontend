import { NextRequest, NextResponse } from 'next/server';
import { getProxyHeaders } from '@/lib/utils/proxyHelper';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ rmaId: string }> }
) {
  try {
    const headers = getProxyHeaders(request);
    const { rmaId } = await params;
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/return/admin/${rmaId}/gateway-refund-status`, {
      headers,
    });

    const data = await response.json();

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}
