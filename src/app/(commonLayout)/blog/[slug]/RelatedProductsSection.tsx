import Image from "next/image";
import Link from "next/link";
import { ShoppingBag, ArrowRight } from "lucide-react";
import { getProductAltText, getProductImageTitle } from "@/lib/utils/seoImageHelper";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";

const API_BASE_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;

interface RelatedProductsSectionProps {
  category?: string;
}

async function getBlogRelatedProducts(category?: string): Promise<any[]> {
  try {
    if (!API_BASE_URL) return [];
    let products: any[] = [];
    if (category) {
      const catSlug = category.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const res = await fetch(`${API_BASE_URL}/product/category/${catSlug}?compact=true&page=1&limit=4`, { next: { revalidate: 3600 } });
      if (res.ok) {
        const json = await res.json();
        products = Array.isArray(json.data) ? json.data : [];
      }
    }
    if (products.length === 0) {
      const featRes = await fetch(`${API_BASE_URL}/product/featured?compact=true&limit=4`, { next: { revalidate: 3600 } });
      if (featRes.ok) {
        const featJson = await featRes.json();
        products = Array.isArray(featJson.data) ? featJson.data : [];
      }
    }
    return products.slice(0, 4);
  } catch (err) {
    console.error("Error fetching blog related products:", err);
    return [];
  }
}

// Async Server Component: fetches products related to the post's category
// independently of the article body, so it can stream in behind a
// <Suspense> boundary below the main article without blocking the
// featured/LCP image in page.tsx.
export default async function RelatedProductsSection({ category }: RelatedProductsSectionProps) {
  const relatedProducts = await getBlogRelatedProducts(category);

  if (relatedProducts.length === 0) return null;

  return (
    <section className="my-12 pt-8 border-t border-slate-200">
      <div className="flex items-center justify-between mb-6 pb-3 border-b border-slate-200">
        <div>
          <h3 className="text-xl sm:text-2xl font-bold text-[#0A3D62] flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-accent-orange-dark" />
            Recommended Equipment & Tools
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Verified industrial supplies related to this guide with GST billing & fast shipping
          </p>
        </div>
        <Link
          href={category ? `/category/${category.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}` : "/products"}
          className="text-xs sm:text-sm font-semibold text-accent-orange-dark hover:text-orange-800 flex items-center gap-1 transition"
        >
          Browse All <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {relatedProducts.map((prod) => {
          const prodSlug = prod.urlSlug || prod._id;
          const prodImg = (Array.isArray(prod.productImages) && prod.productImages[0]) || prod.image || "/logo1.png";
          const displayPrice = prod.finalPrice || prod.discountPrice || prod.price;

          return (
            <Link
              key={prod._id}
              href={`/product/${encodeURIComponent(prodSlug)}`}
              className="group bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md hover:border-orange-300 transition-all flex flex-col p-3"
            >
              <div className="relative w-full h-40 bg-gray-50 rounded-lg overflow-hidden mb-3">
                <Image
                  src={getOptimizedImageUrl(prodImg, '400') || prodImg}
                  alt={getProductAltText(prod, { context: 'card' })}
                  title={getProductImageTitle(prod, { context: 'card' })}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-contain p-2 group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              {prod.brand && (
                <span className="text-[11px] font-semibold text-accent-orange-dark uppercase tracking-wider mb-1">
                  {prod.brand}
                </span>
              )}
              <h4 className="font-semibold text-xs sm:text-sm text-slate-800 line-clamp-2 mb-2 group-hover:text-orange-600 transition-colors">
                {prod.name}
              </h4>
              <div className="mt-auto pt-2 border-t border-slate-100 flex items-center justify-between">
                {displayPrice && displayPrice > 0 ? (
                  <span className="text-sm font-bold text-slate-900">
                    ₹{Number(displayPrice).toLocaleString("en-IN")}
                    <span className="ml-1 text-[10px] font-normal text-slate-600">+ GST</span>
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-orange-600">
                    Quote on Request
                  </span>
                )}
                <span className="text-[11px] font-medium text-accent-orange-dark group-hover:text-orange-700 transition-colors">
                  View Product →
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
