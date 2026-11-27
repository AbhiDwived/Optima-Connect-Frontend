import ProductReviewsSectionClient from "./ProductReviewsSectionClient";

interface ProductReviewsSectionProps {
  productId: string;
  productName?: string;
  initialReviews?: any[];
}

async function getReviews(productId: string) {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/reviews/${encodeURIComponent(productId)}`,
      { next: { revalidate: 60 } }
    );
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json?.data) ? json.data : [];
  } catch (error) {
    console.error("Failed to load reviews:", error);
    return [];
  }
}

// Async Server Component: fetches reviews independently of the product
// shell so it can stream in behind a <Suspense> boundary without blocking
// the LCP gallery image in page.tsx.
export default async function ProductReviewsSection({ productId, productName, initialReviews }: ProductReviewsSectionProps) {
  const reviews = initialReviews && initialReviews.length > 0 ? initialReviews : await getReviews(productId);
  return <ProductReviewsSectionClient initialReviews={reviews} productName={productName} />;
}
