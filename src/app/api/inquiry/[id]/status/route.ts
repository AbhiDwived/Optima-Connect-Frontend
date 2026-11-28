import { NextRequest, NextResponse } from 'next/server';
import { getProxyHeaders } from '@/lib/utils/proxyHelper';

const API_URL = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const headers = getProxyHeaders(request, {
      'Content-Type': 'application/json',
    });

    const response = await fetch(`${API_URL}/inquiry/${id}/status`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify(body),
    });
    
    const data = await response.json();
    
    return NextResponse.json(data, { status: response.status });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: 'Internal server error', error: error?.message },
      { status: 500 }
    );
  }
}