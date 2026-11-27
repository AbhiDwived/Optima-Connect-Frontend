"use client";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { AlertTriangle, Package, Plus, Store, Trash2, X } from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi } from "../lib/marketingApi";
import {
  MarketplaceSeoSummary,
  MarketplaceSurface,
  ProductDataQuality,
  RfqStats,
  TIndexingStatus,
  TSurfaceType,
} from "@/app/types/marketing.types";
import StatCard from "../components/StatCard";

const emptyForm: Partial<MarketplaceSurface> = { surfaceType: "category", label: "", indexingStatus: "pending", schemaStatus: "missing" };

const MarketplaceSeoPage = () => {
  const [surfaces, setSurfaces] = useState<MarketplaceSurface[]>([]);
  const [summary, setSummary] = useState<MarketplaceSeoSummary | null>(null);
  const [productQuality, setProductQuality] = useState<ProductDataQuality | null>(null);
  const [rfq, setRfq] = useState<RfqStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Partial<MarketplaceSurface>>(emptyForm);

  const fetchAll = async () => {
    try {
      const [surfacesRes, summaryRes, qualityRes, rfqRes] = await Promise.all([
        marketingApi.get("/marketplace-seo/surfaces"),
        marketingApi.get("/marketplace-seo/summary"),
        marketingApi.get("/marketplace-seo/product-quality"),
        marketingApi.get("/marketplace-seo/rfq-stats"),
      ]);
      setSurfaces(surfacesRes.data.data);
      setSummary(summaryRes.data.data);
      setProductQuality(qualityRes.data.data);
      setRfq(rfqRes.data.data);
    } catch {
      toast.error("Failed to load marketplace SEO data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const submitForm = async () => {
    if (!form.label) {
      toast.error("Label is required");
      return;
    }
    try {
      await marketingApi.post("/marketplace-seo/surfaces", form);
      toast.success("Surface added");
      setShowForm(false);
      setForm(emptyForm);
      fetchAll();
    } catch {
      toast.error("Failed to save surface");
    }
  };

  const setIndexing = async (s: MarketplaceSurface, indexingStatus: TIndexingStatus) => {
    try {
      await marketingApi.put(`/marketplace-seo/surfaces/${s._id}`, { indexingStatus });
      fetchAll();
    } catch {
      toast.error("Failed to update");
    }
  };

  const remove = async (id: string) => {
    try {
      await marketingApi.delete(`/marketplace-seo/surfaces/${id}`);
      fetchAll();
    } catch {
      toast.error("Failed to delete");
    }
  };

  return (
    <div className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Marketplace SEO</h1>
          <p className="text-sm text-gray-500">
            Category/product indexing, seller SEO checklist, and live product data-quality checks.
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600"
        >
          <Plus size={15} />
          Add Surface
        </button>
      </div>

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard icon={<Store />} title="Indexed Categories" value={`${summary.indexedCategories}/${summary.totalCategories}`} />
          <StatCard icon={<Package />} title="Brand Coverage" value={`${summary.schemaCoveragePercent}%`} color="text-green-600" />
          <StatCard icon={<AlertTriangle />} title="RFQ Submissions" value={summary.rfqSubmissions} color="text-blue-600" />
          <StatCard icon={<Package />} title="Live Products" value={productQuality?.totalLiveProducts ?? "—"} />
        </div>
      )}

      {productQuality && (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
          <h2 className="font-semibold text-gray-800 mb-3">Product Data-Completeness (live from catalog)</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <div>
              <p className="text-xs text-gray-400">Missing Brand</p>
              <p className="font-semibold text-amber-600">{productQuality.missingBrand}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">Missing Images</p>
              <p className="font-semibold text-amber-600">{productQuality.missingImages}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">Thin Description</p>
              <p className="font-semibold text-amber-600">{productQuality.missingDescription}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">Out of Stock</p>
              <p className="font-semibold text-red-600">{productQuality.outOfStock}</p>
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-3">{productQuality.note}</p>
        </div>
      )}

      {rfq && rfq.topProducts.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
          <h2 className="font-semibold text-gray-800 mb-3">Top RFQ / Bulk Quote Products</h2>
          <div className="space-y-1">
            {rfq.topProducts.map((p) => (
              <div key={p.productId} className="flex items-center justify-between text-sm border-b border-gray-50 pb-1">
                <span className="text-gray-700">{p.productName}</span>
                <span className="font-medium text-gray-800">{p.submissions} submissions</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4">
        <h2 className="font-semibold text-gray-800 mb-3">Indexing & Schema Surfaces</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                {["Type", "Label", "Indexing", "Schema", "Owner", "Priority", ""].map((h) => (
                  <th key={h} className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-3 py-6 text-center text-gray-400">
                    Loading...
                  </td>
                </tr>
              ) : surfaces.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-3 py-6 text-center text-gray-400">
                    No surfaces tracked yet.
                  </td>
                </tr>
              ) : (
                surfaces.map((s) => (
                  <tr key={s._id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-3 py-3 capitalize">{s.surfaceType}</td>
                    <td className="px-3 py-3 font-medium text-gray-800">{s.label}</td>
                    <td className="px-3 py-3">
                      <select
                        value={s.indexingStatus}
                        onChange={(e) => setIndexing(s, e.target.value as TIndexingStatus)}
                        className="border border-gray-200 rounded-md px-2 py-1 text-xs"
                      >
                        <option value="pending">Pending</option>
                        <option value="indexed">Indexed</option>
                        <option value="noindex">Noindex</option>
                      </select>
                    </td>
                    <td className="px-3 py-3 capitalize text-gray-600">{s.schemaStatus}</td>
                    <td className="px-3 py-3 text-gray-600">{s.owner ?? "—"}</td>
                    <td className="px-3 py-3 text-gray-600">{s.priority ?? "—"}</td>
                    <td className="px-3 py-3">
                      <button onClick={() => remove(s._id)} className="text-gray-400 hover:text-red-600">
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-800">Add Surface</h2>
              <button onClick={() => setShowForm(false)}>
                <X size={18} className="text-gray-400" />
              </button>
            </div>
            <select
              value={form.surfaceType}
              onChange={(e) => setForm({ ...form, surfaceType: e.target.value as TSurfaceType })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            >
              <option value="category">Category page</option>
              <option value="productTemplate">Product template</option>
              <option value="sellerProfile">Seller profile</option>
            </select>
            <input
              placeholder="Label *"
              value={form.label ?? ""}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <input
              placeholder="URL"
              value={form.url ?? ""}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <input
              placeholder="Owner"
              value={form.owner ?? ""}
              onChange={(e) => setForm({ ...form, owner: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600">
                Cancel
              </button>
              <button onClick={submitForm} className="px-4 py-2 rounded-lg bg-[#F6550C] text-white text-sm font-medium hover:bg-orange-600">
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["marketing"]}>
      <MarketplaceSeoPage />
    </WithAuth>
  );
}
