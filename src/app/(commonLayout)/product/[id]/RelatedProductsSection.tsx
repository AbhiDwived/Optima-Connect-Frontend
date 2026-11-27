import RelatedProducts from "../../components/ui/RelatedProducts";
import { pruneProductForCard } from "@/lib/utils/productUtils";

interface RelatedProductsSectionProps {
  productId: string;
}

async function getRelatedProducts(productId: string) {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/product/${productId}/related`,
      { next: { revalidate: 60 } }
    );
    if (!res.ok) return [];
    const json = await res.json();
    const data = Array.isArray(json?.data) ? json.data : [];
    return data.filter((prod: any) => prod._id !== productId);
  } catch (error) {
    console.error("Failed to load related products:", error);
    return [];
  }
}

// Async Server Component: fetches related products independently of the
// product shell so it can stream in behind a <Suspense> boundary without
// blocking the LCP gallery image in page.tsx.
export default async function RelatedProductsSection({ productId }: RelatedProductsSectionProps) {
  const rawProducts = await getRelatedProducts(productId);
  const products = rawProducts.map(pruneProductForCard);
  return <RelatedProducts products={products} />;
}
