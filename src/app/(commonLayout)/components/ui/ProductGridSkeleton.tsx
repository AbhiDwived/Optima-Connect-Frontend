import ProductCardSkeleton from "../skeleton/ProductCardSkeleton";

export default function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="w-full py-2 sm:py-4 px-2 sm:px-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-4">
        {Array.from({ length: count }).map((_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
