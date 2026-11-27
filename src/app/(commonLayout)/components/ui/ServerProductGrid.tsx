import ProductRowScroller from "./ProductRowScroller";
import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Star } from "lucide-react";
import { calculateDiscountPercentage, calculateFinalPrice, formatPrice, getGstRate, MAX_DISPLAY_DISCOUNT_PCT } from "@/lib/utils/productUtils";
import { getOptimizedImageUrl, getSafeImageUrl } from "@/lib/utils/imageUrlHelper";
import { getProductAltText, getProductImageTitle } from "@/lib/utils/seoImageHelper";
import { WishlistButton, CardHoverActions } from "./ProductCardActions";
import type { Product } from "./ProductCart";

interface ServerProductGridProps {
  products: Product[];
  columns?: number;
  singleRow?: boolean;
  eagerCount?: number;
}


const getProductHref = (product: Product) => {
  const rawSlug = (product as any).urlSlug || (typeof product.slug === "object" ? (product.slug as any)?.slug : product.slug);
  if (rawSlug && typeof rawSlug === "string" && rawSlug.trim() !== "") {
    return `/product/${encodeURIComponent(rawSlug.trim())}`;
  }
  const sanitizedName = product.name?.replace(/[<>"'&]/g, "").trim() || "";
  const fallbackSlug = sanitizedName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || product._id;
  return `/product/${encodeURIComponent(fallbackSlug)}`;
};

export default function ServerProductGrid({
  products,
  columns,
  singleRow,
  eagerCount,
}: ServerProductGridProps) {
  const maxCount = singleRow ? (columns || 6) : products.length;
  const currentProducts = singleRow ? products.slice(0, maxCount) : products;

  if (!currentProducts || currentProducts.length === 0) {
    return (
      <p className="col-span-full text-center text-gray-500 py-4">
        No products found.
      </p>
    );
  }

  const gridColsClass =
    columns === 7
      ? "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7"
      : columns === 5
      ? "grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
      : columns === 4
      ? "grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4"
      : "grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6";

  const containerClass = singleRow
    ? `w-full px-1 py-1 flex sm:grid overflow-x-auto sm:overflow-visible gap-1.5 sm:gap-2 lg:gap-3 scrollbar-none snap-x snap-mandatory ${gridColsClass}`
    : `w-full px-1 py-1 grid gap-1 sm:gap-2 lg:gap-3 ${gridColsClass}`;

  const isRow = singleRow && columns === 12;
  const cards = currentProducts.map((product, index) => {
        const firstVariant = product.variants?.[0];
        const variantDiscount = firstVariant?.discount;
        const variantPrice = firstVariant?.baseprice || firstVariant?.price;
        const variantFinalPrice = firstVariant?.finalprice;

        const originalPrice = (product as any).mrp || variantPrice || product.price || 0;
        const computedFinalPrice = calculateFinalPrice(
          product.price,
          product.discountPrice,
          (product as any).discountPercentage,
          (product as any).finalPrice
        );
        const sellingPrice = variantFinalPrice || computedFinalPrice || originalPrice;

        const rawDiscountPercent =
          variantDiscount ||
          calculateDiscountPercentage(
            product.price,
            product.discountPrice,
            (product as any).discountPercentage
          );

        const rawEffectiveDiscount =
          rawDiscountPercent > 0
            ? Math.round(rawDiscountPercent)
            : originalPrice > sellingPrice && originalPrice > 0
            ? Math.round(((originalPrice - sellingPrice) / originalPrice) * 100)
            : 0;
        const effectiveDiscountPercent = rawEffectiveDiscount > MAX_DISPLAY_DISCOUNT_PCT ? 0 : rawEffectiveDiscount;

        const isDiscounted = effectiveDiscountPercent > 0 && originalPrice > sellingPrice;
        const productHref = getProductHref(product);

        const validImage =
          product.productImages?.find(
            (img) => img && typeof img === "string" && (img.startsWith("http") || img.startsWith("/"))
          ) ||
          (typeof (product as any).image === "string" && (product as any).image ? (product as any).image : null) ||
          product.variants
            ?.flatMap((v) => v.images || [])
            .find((img) => img && typeof img === "string" && (img.startsWith("http") || img.startsWith("/"))) ||
          null;

        const isAboveTheFold = typeof eagerCount === "number" ? index < eagerCount : false;
        const productAltText = getProductAltText(product, { context: 'grid' });
        const productTitleText = getProductImageTitle(product, { context: 'grid' });

        return (
          <div
            key={product._id}
            className={`relative bg-white border rounded-lg overflow-hidden shadow hover:shadow-md transition-transform duration-300 hover:scale-[1.03] group flex flex-col ${
              isRow ? "shrink-0 w-[150px] sm:w-[170px] xl:w-[178px] snap-start" : singleRow ? "shrink-0 w-[145px] sm:w-auto snap-start" : ""
            }`}
          >
            <div className="flex items-center justify-between px-2 pt-1.5 min-h-[44px]">
              {isDiscounted ? (
                <span className="ig-card-badge">
                  {effectiveDiscountPercent}% OFF
                </span>
              ) : (
                <span />
              )}

              <WishlistButton
                productId={String(product._id)}
                productName={product.name || "Product"}
                className="ig-wish-btn"
              />
            </div>

            <Link
              href={productHref}
              prefetch={false}
              aria-label={product.name?.replace(/[<>"'&]/g, "") || "View product"}
              className="ig-card-link"
            >
              <div className="relative w-full h-28 sm:h-36 aspect-square bg-white">
                {(() => {
                  const safeImage = validImage ? getSafeImageUrl(validImage, "") : "";
                  return safeImage ? (
                    <Image
                      src={safeImage}
                      alt={productAltText}
                      title={productTitleText}
                      fill
                      priority={isAboveTheFold}
                      loading={isAboveTheFold ? "eager" : "lazy"}
                      fetchPriority={isAboveTheFold ? "high" : "low"}
                      quality={60}
                      sizes="(max-width: 640px) 45vw, (max-width: 1024px) 25vw, 200px"
                      className="object-contain p-1 sm:p-2 group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center text-gray-400 text-sm">
                      No Image
                    </span>
                  );
                })()}
              </div>

              <div className="p-2 sm:p-3 space-y-0.5">
                <p className="text-xs sm:text-sm font-semibold text-gray-800 truncate">
                  {product.name?.replace(/[<>"'&]/g, "") || "Product"}
                </p>

                {product.brand && (
                  <p className="text-xs text-gray-600">{product.brand.replace(/[<>"'&]/g, "")}</p>
                )}

                <p className="text-xs text-gray-700 font-medium">
                  {product.category?.replace(/[<>"'&]/g, "") || "Category"}
                </p>

                <div className="flex items-baseline flex-wrap gap-1.5 pt-0.5">
                  {isDiscounted ? (
                    <>
                      <span className="text-[#9A3412] font-bold text-xs sm:text-sm">
                        ₹{formatPrice(sellingPrice)}
                      </span>
                      <span className="text-[11px] sm:text-xs text-gray-600 line-through">
                        ₹{formatPrice(originalPrice)}
                      </span>
                    </>
                  ) : (
                    <span className="text-gray-900 font-bold text-xs sm:text-sm">
                      ₹{formatPrice(originalPrice)}
                    </span>
                  )}
                  <span className="text-[10px] text-gray-600">+ {getGstRate(product)}% GST</span>
                </div>

                {(product.totalReviews || 0) > 0 && (
                  <div className="flex items-center gap-1 text-xs text-amber-800 group-hover:opacity-0 transition-opacity duration-300">
                    <Star size={13} fill="#d97706" strokeWidth={1.5} className="text-amber-700 shrink-0" />
                    <span className="font-semibold text-gray-800">
                      {(product.averageRating || product.rating || 0).toFixed(1)}
                    </span>
                    <span className="text-gray-600 text-[11px]">({product.totalReviews})</span>
                  </div>
                )}

                <div
                  className={`ig-card-stock ${
                    product.stockQuantity <= 0
                      ? "text-red-700"
                      : product.stockQuantity < 5
                      ? "text-red-800"
                      : "text-green-700"
                  }`}
                >
                  {product.stockQuantity <= 0
                    ? "Out of Stock"
                    : product.stockQuantity < 5
                    ? `Only ${product.stockQuantity} left`
                    : "In Stock"}
                </div>
              </div>
            </Link>

            <CardHoverActions
              productId={String(product._id)}
              productName={product.name || "Product"}
              productBrand={product.brand || ""}
              productCategory={product.category || ""}
              stockQuantity={Number(product.stockQuantity || 0)}
              sellingPrice={sellingPrice}
              originalPrice={originalPrice}
              productSlug={productHref}
            />
          </div>
        );
      });

  if (isRow) return <ProductRowScroller>{cards}</ProductRowScroller>;
  return <div className={containerClass}>{cards}</div>;
}
