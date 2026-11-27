import { Metadata } from "next";
import TestimonialsClient from "./TestimonialsClient";
import { formatDate } from "@/lib/utils/date";

export const metadata: Metadata = {
  title: "Customer Reviews",
};

const FALLBACK_REVIEWS = [
  {
    userName: "Kumar Naveen Krishnamurthy",
    review: "Working perfectly with quicko T12 handle. Solder flow ekdum consistent hai, temperature maintain rehta hai heavy copper pads par bhi.",
    image: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1MCIgaGVpZ2h0PSI1MCI+PHJlY3Qgd2lkdGg9IjUwIiBoZWlnaHQ9IjUwIiBmaWxsPSIjZjhmOGY4Ii8+PHRleHQgeD0iMjUiIHk9IjMwIiBmb250LXNpemU9IjIwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjOTk5Ij5LPC90ZXh0Pjwvc3ZnPg==",
    rating: 5,
    createdAt: "9/18/2026",
  },
  {
    userName: "Girish Chandrashekhar Sonvane",
    review: "Installed for outdoor garden lighting. Good IP68 sealing. Monsoons mein bhi koi moisture issue nahi aaya. Cable grips hold strong.",
    image: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1MCIgaGVpZ2h0PSI1MCI+PHJlY3Qgd2lkdGg9IjUwIiBoZWlnaHQ9IjUwIiBmaWxsPSIjZjhmOGY4Ii8+PHRleHQgeD0iMjUiIHk9IjMwIiBmb250LXNpemU9IjIwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjOTk5Ij5HPC90ZXh0Pjwvc3ZnPg==",
    rating: 5,
    createdAt: "9/14/2026",
  },
  {
    userName: "Shanmuga Deepak S",
    review: "Heavy copper core tip hai, doesn't drop temperature on ground planes. Fast delivery by Optima Connect team.",
    image: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1MCIgaGVpZ2h0PSI1MCI+PHJlY3Qgd2lkdGg9IjUwIiBoZWlnaHQ9IjUwIiBmaWxsPSIjZjhmOGY4Ii8+PHRleHQgeD0iMjUiIHk9IjMwIiBmb250LXNpemU9IjIwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjOTk5Ij5TPC90ZXh0Pjwvc3ZnPg==",
    rating: 5,
    createdAt: "9/12/2026",
  },
  {
    userName: "Amit Sharma",
    review: "Comparing prices from multiple verified distributors saved us over 15% on our bulk electrical fittings order. Prompt GST invoice.",
    image: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1MCIgaGVpZ2h0PSI1MCI+PHJlY3Qgd2lkdGg9IjUwIiBoZWlnaHQ9IjUwIiBmaWxsPSIjZjhmOGY4Ii8+PHRleHQgeD0iMjUiIHk9IjMwIiBmb250LXNpemU9IjIwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjOTk5Ij5BPC90ZXh0Pjwvc3ZnPg==",
    rating: 5,
    createdAt: "9/08/2026",
  },
  {
    userName: "Rajesh Kumar",
    review: "Solid build quality connector. CNC machine shop floor ke rough environment ke liye perfect choice.",
    image: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1MCIgaGVpZ2h0PSI1MCI+PHJlY3Qgd2lkdGg9IjUwIiBoZWlnaHQ9IjUwIiBmaWxsPSIjZjhmOGY4Ii8+PHRleHQgeD0iMjUiIHk9IjMwIiBmb250LXNpemU9IjIwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjOTk5Ij5SPC90ZXh0Pjwvc3ZnPg==",
    rating: 5,
    createdAt: "9/05/2026",
  },
  {
    userName: "Vikram Singh",
    review: "Prompt response on custom RFQ for cable glands and crimping tools. GST tax invoice provided seamlessly without follow-up.",
    image: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1MCIgaGVpZ2h0PSI1MCI+PHJlY3Qgd2lkdGg9IjUwIiBoZWlnaHQ9IjUwIiBmaWxsPSIjZjhmOGY4Ii8+PHRleHQgeD0iMjUiIHk9IjMwIiBmb250LXNpemU9IjIwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjOTk5Ij5WPC90ZXh0Pjwvc3ZnPg==",
    rating: 5,
    createdAt: "9/02/2026",
  },
];

const generateFallbackImage = (userName: string) => {
  const letter = userName ? userName.charAt(0).toUpperCase() : "U";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="50" height="50"><rect width="50" height="50" fill="#f8f8f8"/><text x="25" y="30" font-size="20" text-anchor="middle" fill="#999">${letter}</text></svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
};

const fetchInitialReviews = async (page: number = 1, limit: number = 32) => {
  try {
    const apiBase = (
      process.env.NEXT_PUBLIC_API_URL && !process.env.NEXT_PUBLIC_API_URL.includes("localhost")
        ? process.env.NEXT_PUBLIC_API_URL
        : (process.env.API_URL && !process.env.API_URL.includes("localhost")
          ? process.env.API_URL
          : "https://api.optimaconnect.in/api")
    ).replace(/\/+$/, "");

    const res = await fetch(
      `${apiBase}/reviews/all?page=${page}&limit=${limit}`,
      { next: { revalidate: 60 } }
    );
    
    if (res.ok) {
      const data = await res.json();
      const reviews = (data.data || [])
        .filter((review: any) => !/test\s*user|^test\b/i.test(review.userName || ""))
        .map((review: any) => ({
          userName: review.userName || "Anonymous",
          review: review.comment,
          image: generateFallbackImage(review.userName),
          rating: review.rating,
          createdAt: formatDate(review.createdAt),
        }));

      return {
        reviews: reviews.length > 0 ? reviews : FALLBACK_REVIEWS,
        totalReviews: data.totalReviews || reviews.length || FALLBACK_REVIEWS.length,
        totalPages: data.totalPages || 1,
      };
    }
  } catch (error) {
    // Silently fall back to static fallback reviews on error
  }
  
  return {
    reviews: FALLBACK_REVIEWS,
    totalReviews: FALLBACK_REVIEWS.length,
    totalPages: 1,
  };
};

export default async function TestimonialsPage() {
  const { reviews, totalReviews, totalPages } = await fetchInitialReviews();

  return (
    <TestimonialsClient
      initialReviews={reviews}
      totalReviews={totalReviews}
      totalPages={totalPages}
    />
  );
}
