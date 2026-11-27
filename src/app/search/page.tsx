"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import axios from "axios";
import Navbar from "../(commonLayout)/components/shared/Navbar";
import ProductCart, { ProductVariant } from "../(commonLayout)/components/ui/ProductCart";
import Loading from "@/app/components/ui/Loading";

export interface Product {
  _id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  discountPrice: number;
  productImages: string[];
  variants: ProductVariant[];
  brand: string;
  stockQuantity: number;
  rating: number;
  category: string;
  stock: number;
}

const SearchPage = () => {
  return (
    <Suspense fallback={<Loading />}>
      <SearchPageContent />
    </Suspense>
  );
};

const SearchPageContent = () => {
  const searchParams = useSearchParams();
  const query = searchParams.get("query");
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalResults, setTotalResults] = useState<number>(0);

  const productsPerPage = 30;

  useEffect(() => {
    setCurrentPage(1);
  }, [query]);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/product`, {
          params: {
            searchTerm: query,
            page: currentPage,
            limit: productsPerPage,
          },
        });
        setProducts(res.data.data || []);
        setTotalPages(res.data.meta?.totalPage || 1);
        setTotalResults(res.data.meta?.total || 0);
      } catch (error) {
        setProducts([]);
        setTotalPages(1);
        setTotalResults(0);
      } finally {
        setLoading(false);
      }
    };

    if (query) {
      fetchProducts();
    } else {
      setProducts([]);
      setTotalPages(1);
      setTotalResults(0);
      setLoading(false);
    }
  }, [query, currentPage]);

  const handlePageChange = (page: number) => {
    if (page < 1 || page > totalPages || page === currentPage) return;
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <section>
      <Navbar />
      <div className="w-full px-4 mt-6">
        {query ? (
          <h1 className="text-xl font-semibold text-gray-700">
            {`Search results for "`}<span className="text-accent-orange-dark">{query}</span>{`"`}
            {!loading && (
              <span className="text-sm font-normal text-gray-400 ml-2">
                ({totalResults} result{totalResults === 1 ? "" : "s"})
              </span>
            )}
          </h1>
        ) : (
          <h1 className="text-xl font-semibold text-gray-700">Search Products</h1>
        )}
      </div>

      {loading ? (
        <Loading />
      ) : (
        <>
          <ProductCart products={products} />

          {totalPages > 1 && (
            <div className="w-full px-4 mt-6 mb-10 flex items-center justify-center gap-2">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600 hover:bg-[#F6550C] hover:text-white hover:border-[#F6550C] disabled:opacity-40 disabled:hover:bg-white disabled:hover:text-gray-600 transition-colors"
              >
                Previous
              </button>
              <span className="text-sm text-gray-500 px-2">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600 hover:bg-[#F6550C] hover:text-white hover:border-[#F6550C] disabled:opacity-40 disabled:hover:bg-white disabled:hover:text-gray-600 transition-colors"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
};

export default SearchPage;
