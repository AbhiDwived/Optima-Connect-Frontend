"use client";

import Link from "next/link";
import { useState, useMemo } from "react";
import { formatPrice, getGstRate } from "@/lib/utils/productUtils";
import { motion } from "framer-motion";
import Image from "next/image";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";
import { getProductAltText, getProductImageTitle } from "@/lib/utils/seoImageHelper";

export type Product = {
  _id: string;
  name: string;
  price: number;
  discountPrice?: number;
  category: string;
  brand?: string;
  productImages: string[];
  slug: string;
  urlSlug?: string;
};

type RelatedProductProps = {
  relatedProducts: Product[];
};

const RelatedProduct = ({ relatedProducts }: RelatedProductProps) => {
  const [currentPage, setCurrentPage] = useState<number>(1);
  const productsPerPage = 30; 

  const totalPages: number = Math.ceil(
    relatedProducts.length / productsPerPage
  );

  const displayedProducts: Product[] = useMemo(
    () =>
      relatedProducts.slice(
        (currentPage - 1) * productsPerPage,
        currentPage * productsPerPage
      ),
    [relatedProducts, currentPage]
  );

  const getProductSlug = (product: Product) => {
    return (product as any).urlSlug || product.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || product._id;
  };

  return (
    <main className="container mx-auto px-4 py-8">
      <h1 className="text-3xl pb-10 font-semibold">Related Products</h1>

      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {displayedProducts.length > 0 ? (
          displayedProducts.map((product) => {
            const productSlug = getProductSlug(product);
            return (
              <motion.div
                key={product._id}
                className="relative bg-white shadow-md rounded-lg overflow-hidden group"
                whileHover={{ scale: 1.03 }}
                transition={{ duration: 0.2 }}
              >
                <Link
                  href={`/product/${encodeURIComponent(productSlug)}`}
                  className="absolute inset-0 z-10"
                  aria-label={product.name}
                />
                <figure className="h-40 flex items-center justify-center overflow-hidden bg-white">
                  {product.productImages?.length > 0 ? (
                    <Image
                      src={getOptimizedImageUrl(product.productImages[0], '400')}
                      alt={getProductAltText(product, { context: 'grid' })}
                      title={getProductImageTitle(product, { context: 'grid' })}
                      width={150}
                      height={150}
                      className="object-contain p-2 max-h-[150px] max-w-[150px] group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <span className="text-3xl font-bold text-gray-500">
                      {product.name[0]}
                    </span>
                  )}
                </figure>

                <div className="p-2 lg:p-4 flex flex-col items-center gap-1">
                  <h2 className="text-sm lg:text-base font-semibold text-center line-clamp-2">
                    {product.name}
                  </h2>

                  {product.brand && (
                    <p className="text-gray-500 text-xs">{product.brand}</p>
                  )}

                  <p className="text-gray-500 text-xs">{product.category}</p>

                  {(() => {
                    const originalPrice = product.price || 0;
                    const sellingPrice = product.discountPrice || (product as any).finalPrice || originalPrice;
                    const discountPercent = (product as any).discountPercentage || (originalPrice > sellingPrice && originalPrice > 0 ? Math.round(((originalPrice - sellingPrice) / originalPrice) * 100) : 0);
                    const isDiscounted = discountPercent > 0 && originalPrice > sellingPrice;

                    return (
                      <div className="flex items-center flex-wrap justify-center gap-1.5 pt-0.5">
                        {isDiscounted ? (
                          <>
                            <span className="text-accent-orange-dark font-bold text-xs sm:text-sm">
                              ₹{formatPrice(sellingPrice)}
                            </span>
                            <span className="line-through text-gray-500 text-[11px] sm:text-xs">
                              ₹{formatPrice(originalPrice)}
                            </span>
                          </>
                        ) : (
                          <span className="text-gray-800 font-bold text-xs sm:text-sm">
                            ₹{formatPrice(originalPrice)}
                          </span>
                        )}
                        <span className="text-[10px] text-gray-600">+ {getGstRate(product as any)}% GST</span>
                      </div>
                    );
                  })()}
                </div>
              </motion.div>
            );
          })
        ) : (
          <p className="text-xl text-gray-600 text-center py-8 px-4">
            No similar items available right now. Please check back later!
          </p>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center mt-6 gap-2">
          <button
            className="inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-3 py-1 text-sm text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage((prev) => prev - 1)}
          >
            Previous
          </button>

          {currentPage > 3 && (
            <>
              <button
                className="inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-3 py-1 text-sm text-gray-700 transition-colors hover:bg-gray-50"
                onClick={() => setCurrentPage(1)}
              >
                1
              </button>
              <span className="inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-3 py-1 text-sm text-gray-700">...</span>
            </>
          )}

          {Array.from(
            { length: Math.min(3, totalPages) },
            (_, index) => currentPage - 1 + index
          )
            .filter((page) => page > 0 && page <= totalPages)
            .map((page) => (
              <button
                key={page}
                className={`inline-flex items-center justify-center rounded-md border px-3 py-1 text-sm transition-colors ${currentPage === page
                    ? "border-[#0A3D62] bg-[#0A3D62] text-white"
                    : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                  }`}
                onClick={() => setCurrentPage(page)}
              >
                {page}
              </button>
            ))}

          {currentPage < totalPages - 2 && (
            <>
              <span className="inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-3 py-1 text-sm text-gray-700">...</span>
              <button
                className="inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-3 py-1 text-sm text-gray-700 transition-colors hover:bg-gray-50"
                onClick={() => setCurrentPage(totalPages)}
              >
                {totalPages}
              </button>
            </>
          )}

          <button
            className="inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-3 py-1 text-sm text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage((prev) => prev + 1)}
          >
            Next
          </button>
        </div>
      )}
    </main>
  );
};

export default RelatedProduct;
