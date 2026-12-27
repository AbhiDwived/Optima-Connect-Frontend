import { NextRequest, NextResponse } from 'next/server';
import { getProxyHeaders } from '@/lib/utils/proxyHelper';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ rmaId: string }> }
) {
  try {
    const body = await request.json();
    const headers = getProxyHeaders(request, {
      'Content-Type': 'application/json'
    });

    const { rmaId } = await params;
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/return/seller/${rmaId}/response`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(body)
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