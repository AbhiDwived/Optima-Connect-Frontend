import React from 'react';
import ServerProductGrid from './ServerProductGrid';

interface RelatedProductsProps {
  products: any[];
}

export default function RelatedProducts({ products }: RelatedProductsProps) {
  if (!products || products.length === 0) return null;

  return (
    <section className="w-full py-4 mt-8">
      <h3 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-4 sm:mb-6">Related Products</h3>
      <ServerProductGrid products={products} columns={7} singleRow />
    </section>
  );
}
