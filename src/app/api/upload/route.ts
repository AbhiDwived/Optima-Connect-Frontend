import { NextRequest, NextResponse } from "next/server";
import { getProxyHeaders } from "@/lib/utils/proxyHelper";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export async function POST(request: NextRequest) {
  try {
    const headers = getProxyHeaders(request);
    const formData = await request.formData();

    console.log('Trying backend URL:', `${API_BASE_URL}/v1/upload/single`);

    let response = await fetch(`${API_BASE_URL}/v1/upload/single`, {
      method: "POST",
      headers,
      body: formData,
    });

    if (response.status === 404) {
      console.log('Trying alternative endpoint:', `${API_BASE_URL}/upload/single`);
      response = await fetch(`${API_BASE_URL}/upload/single`, {
        method: "POST",
        headers,
        body: formData,
      });
    }
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Backend upload error:', response.status, errorText);
      return NextResponse.json({ 
        success: false, 
        message: `Upload failed: ${response.status} - ${errorText}` 
      }, { status: response.status });
    }
    
    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Upload API error:', error);
    return NextResponse.json({ 
      success: false, 
      message: error.message || "Failed to upload image" 
    }, { status: 500 });
  }
}