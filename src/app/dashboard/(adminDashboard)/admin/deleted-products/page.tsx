"use client";

import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import Image from "next/image";
import { RotateCcw, Trash2, Search, AlertTriangle, CheckCircle2, RefreshCw } from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import toast from "@/app/lib/toast";
import { getSafeImageUrl } from "@/lib/utils/imageUrlHelper";
import ConfirmationModal from "@/app/(commonLayout)/components/ConfirmationModal/ConfirmationModal";

interface DeletedProduct {
  _id: string;
  name: string;
  sku?: string;
  urlSlug?: string;
  brand?: string;
  category?: string;
  price?: number;
  discountPrice?: number;
  finalPrice?: number;
  productImages?: string[];
  sellerName?: string;
  sellerEmail?: string;
  deletedBy?: string;
  updatedAt?: string;
}

type ModalAction =
  | { type: "recover_single"; product: DeletedProduct }
  | { type: "recover_all" }
  | { type: "permanent_single"; product: DeletedProduct }
  | { type: "permanent_all" }
  | null;

const DeletedProductsPage = () => {
  const [products, setProducts] = useState<DeletedProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [modalAction, setModalAction] = useState<ModalAction>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setDebouncedSearch(searchTerm.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const fetchDeletedProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/product/deleted`, {
        params: {
          page,
          limit: 30,
          ...(debouncedSearch ? { searchTerm: debouncedSearch } : {}),
        },
        withCredentials: true,
      });
      const data = res.data?.data || {};
      setProducts(Array.isArray(data.products) ? data.products : []);
      setTotal(Number(data.total || 0));
      setTotalPages(Math.max(1, Number(data.totalPages || 1)));
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to load deleted products");
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch]);

  useEffect(() => {
    fetchDeletedProducts();
  }, [fetchDeletedProducts]);

  const handleConfirmAction = async () => {
    if (!modalAction) return;
    setActionLoading(true);
    try {
      if (modalAction.type === "recover_single") {
        await axios.patch(
          `${process.env.NEXT_PUBLIC_API_URL}/product/recover/${modalAction.product._id}`,
          {},
          { withCredentials: true }
        );
        toast.success(`Recovered "${modalAction.product.name}"`);
      } else if (modalAction.type === "recover_all") {
        const res = await axios.patch(
          `${process.env.NEXT_PUBLIC_API_URL}/product/recover-all`,
          {},
          { withCredentials: true }
        );
        toast.success(res.data?.message || "All deleted products recovered");
      } else if (modalAction.type === "permanent_single") {
        await axios.delete(
          `${process.env.NEXT_PUBLIC_API_URL}/product/permanent/${modalAction.product._id}`,
          { withCredentials: true }
        );
        toast.success(`Permanently deleted "${modalAction.product.name}"`);
      } else if (modalAction.type === "permanent_all") {
        const res = await axios.delete(
          `${process.env.NEXT_PUBLIC_API_URL}/product/permanent-all`,
          { withCredentials: true }
        );
        toast.success(res.data?.message || "All deleted products permanently removed");
      }
      setModalAction(null);
      await fetchDeletedProducts();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Action failed");
    } finally {
      setActionLoading(false);
    }
  };

  const getModalText = () => {
    if (!modalAction) return { title: "", message: "" };
    switch (modalAction.type) {
      case "recover_single":
        return {
          title: "Recover Product",
          message: `Recover "${modalAction.product.name}" and restore it as active in catalog & search?`,
        };
      case "recover_all":
        return {
          title: "Recover All Deleted Products",
          message: `Recover all ${total} soft-deleted product(s) and restore them to active catalog & search?`,
        };
      case "permanent_single":
        return {
          title: "Permanently Delete Product",
          message: `Are you sure you want to permanently delete "${modalAction.product.name}"? This cannot be undone.`,
        };
      case "permanent_all":
        return {
          title: "Permanently Delete All Products",
          message: `Are you sure you want to permanently delete ALL ${total} soft-deleted product(s) from the database? This cannot be undone.`,
        };
    }
  };

  const modalText = getModalText();

  return (
    <div className="p-4 sm:p-6 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-white p-4 sm:p-5 rounded-xl border border-gray-200 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Trash2 className="w-6 h-6 text-red-600" />
            Deleted Products
            <span className="text-sm font-semibold bg-red-50 text-red-700 border border-red-200 px-2.5 py-0.5 rounded-full">
              {total}
            </span>
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Soft-deleted products can be recovered back to active catalog or permanently removed.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={fetchDeletedProducts}
            disabled={loading || actionLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setModalAction({ type: "recover_all" })}
            disabled={total === 0 || actionLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            Recover All ({total})
          </button>
          <button
            type="button"
            onClick={() => setModalAction({ type: "permanent_all" })}
            disabled={total === 0 || actionLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer"
          >
            <AlertTriangle className="w-4 h-4" />
            Delete All Permanently
          </button>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search deleted products by name, SKU, brand, seller..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-gray-500 text-sm">Loading deleted products...</div>
        ) : products.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <Trash2 className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="font-medium text-gray-700">No soft-deleted products found</p>
            <p className="text-xs text-gray-400 mt-1">
              {debouncedSearch ? "Try clearing your search query." : "Trash is empty."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50 text-xs font-semibold text-gray-600 uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Product</th>
                  <th className="px-4 py-3 text-left">Brand / Category</th>
                  <th className="px-4 py-3 text-left">Seller</th>
                  <th className="px-4 py-3 text-left">Price</th>
                  <th className="px-4 py-3 text-left">Deleted By / Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {products.map((p) => {
                  const img = getSafeImageUrl(p.productImages?.[0] || null, "/placeholder.png");
                  const sellPrice = p.finalPrice ?? p.discountPrice ?? p.price ?? 0;
                  return (
                    <tr key={p._id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Image
                            src={img}
                            alt={p.name}
                            width={44}
                            height={44}
                            className="w-11 h-11 rounded-lg object-cover border border-gray-200 shrink-0 bg-white"
                          />
                          <div className="min-w-0">
                            <p className="font-medium text-gray-900 line-clamp-1">{p.name}</p>
                            <p className="text-xs text-gray-500 font-mono">{p.sku || p._id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-700">
                        <p className="font-medium">{p.brand || "—"}</p>
                        <p className="text-xs text-gray-500">{p.category || "—"}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-700">
                        <p className="font-medium">{p.sellerName || "—"}</p>
                        <p className="text-xs text-gray-500">{p.sellerEmail || "—"}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-gray-900">₹{Number(sellPrice).toLocaleString("en-IN")}</p>
                        {p.price && p.price > sellPrice && (
                          <p className="text-xs text-gray-400 line-through">₹{Number(p.price).toLocaleString("en-IN")}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-600">
                        <p className="capitalize font-medium">{p.deletedBy || "unknown"}</p>
                        <p className="text-gray-400">
                          {p.updatedAt ? new Date(p.updatedAt).toLocaleString("en-IN") : "—"}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setModalAction({ type: "recover_single", product: p })}
                            disabled={actionLoading}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 disabled:opacity-50 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Recover
                          </button>
                          <button
                            type="button"
                            onClick={() => setModalAction({ type: "permanent_single", product: p })}
                            disabled={actionLoading}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete Permanently
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 bg-gray-50 text-xs text-gray-600">
            <span>
              Page {page} of {totalPages} ({total} total)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded border border-gray-300 bg-white disabled:opacity-50 cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1 rounded border border-gray-300 bg-white disabled:opacity-50 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmationModal
        isOpen={Boolean(modalAction)}
        onClose={() => !actionLoading && setModalAction(null)}
        onConfirm={handleConfirmAction}
        title={modalText.title}
        message={modalText.message}
      />
    </div>
  );
};

export default function ProtectedDeletedProductsPage() {
  return (
    <WithAuth requiredRoles={["admin"]}>
      <DeletedProductsPage />
    </WithAuth>
  );
}
