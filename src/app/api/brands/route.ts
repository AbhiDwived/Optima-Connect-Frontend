import { NextResponse } from "next/server";

const API_BASE_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;

export async function GET() {
  try {
    const response = await fetch(`${API_BASE_URL}/brand?compact=true`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      next: { revalidate: 60 },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return NextResponse.json({ success: true, data: data.data || [] });
  } catch (error) {
    console.error("Brands API error:", error);
    return NextResponse.json({ success: false, message: "Failed to fetch brands" }, { status: 500 });
  }
}
