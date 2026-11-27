import React from "react";

const ProductsRequestSkeleton = () => {
  return (
    <div className="w-full" aria-hidden="true">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((_, i) => (
          <div
            key={i}
            className="bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col overflow-hidden h-[400px]"
          >
            <div className="h-56 bg-gray-100 animate-pulse relative" />

            <div className="p-5 flex-1 flex flex-col">
              <div className="mb-4 space-y-2">
                <div className="h-5 w-3/4 bg-gray-200 rounded animate-pulse" />
                <div className="h-4 w-1/2 bg-gray-200 rounded animate-pulse" />
                <div className="h-6 w-1/3 bg-gray-200 rounded animate-pulse mt-2" />
              </div>

              <div className="space-y-2 mb-4 flex-1">
                <div className="h-3 w-full bg-gray-100 rounded animate-pulse" />
                <div className="h-3 w-full bg-gray-100 rounded animate-pulse" />
                <div className="h-3 w-2/3 bg-gray-100 rounded animate-pulse" />
              </div>

              <div className="pt-4 border-t border-gray-50 mt-auto">
                <div className="flex justify-between items-center mb-4">
                  <div className="space-y-1">
                    <div className="h-2 w-10 bg-gray-100 rounded animate-pulse" />
                    <div className="h-3 w-20 bg-gray-200 rounded animate-pulse" />
                  </div>
                  <div className="h-3 w-12 bg-gray-200 rounded animate-pulse" />
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex-1 h-9 bg-gray-100 rounded-lg animate-pulse" />
                  <div className="h-9 w-16 bg-gray-200 rounded-lg animate-pulse" />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProductsRequestSkeleton;
