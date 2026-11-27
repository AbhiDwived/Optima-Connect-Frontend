import type { Metadata } from "next";
import ServerProductGrid from "../components/ui/ServerProductGrid";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";
import ReactDOM from "react-dom";

export const metadata: Metadata = {
  title: "Industrial Tools & Machinery Catalog",
  description:
    "Explore new arrivals, featured tools, and industrial equipment from verified suppliers across India on Optima Connect.",
  keywords: [
    "industrial tools catalog",
    "buy industrial equipment India",
    "testing instruments online",
    "hardware tools",
    "power tools",
    "new industrial arrivals",
  ],
  alternates: {
    canonical: "/product",
  },
};

const API_BASE_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;

async function getProducts(path: string) {
  if (!API_BASE_URL) return [];

  try {
    const res = await fetch(`${API_BASE_URL}${path}`, { next: { revalidate: 60 } });
    if (!res.ok) return [];

    const data = await res.json();
    return Array.isArray(data?.data) ? data.data.slice(0, 6) : [];
  } catch {
    return [];
  }
}

const Product = async () => {
  const [featuredProducts, newArrivalProducts, allProducts] = await Promise.all([
    getProducts("/product/featured?compact=true"),
    getProducts("/product/new-arrivals?compact=true"),
    getProducts("/product?limit=6&compact=true"),
  ]);

  const firstProduct = newArrivalProducts[0];
  const firstImg = firstProduct?.productImages?.[0] || (firstProduct as any)?.image;
  if (firstImg && typeof firstImg === "string" && (firstImg.startsWith("http") || firstImg.startsWith("/"))) {
    const opt = getOptimizedImageUrl(firstImg, "400");
    ReactDOM.preload(`/_next/image?url=${encodeURIComponent(opt)}&w=200&q=60`, {
      as: "image",
      fetchPriority: "high",
    });
  }

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-6">
      <h1 className="text-3xl font-bold text-center mb-8 text-gray-900">
        Industrial Products Directory
      </h1>

      <section>
        <h2 className="text-2xl font-semibold text-gray-800 mb-4">
          New Arrivals
        </h2>
        <ServerProductGrid products={newArrivalProducts} eagerCount={2} />
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold text-gray-800 mb-4">
          Featured Products
        </h2>
        <ServerProductGrid products={featuredProducts} />
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold text-gray-800 mb-4">
          All Products
        </h2>
        <ServerProductGrid products={allProducts} />
      </section>
    </div>
  );
};

export default Product;
