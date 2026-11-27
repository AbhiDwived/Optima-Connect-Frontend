"use client";

import React, { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import {
  X,
  Trash2,
  Plus,
  ChevronDown,
  Lock,
  Search,
  Check,
  Loader2,
} from "lucide-react";
import { toast } from "react-hot-toast";

const RichTextEditor = dynamic(() => import("./RichTextEditor"), {
  ssr: false,
  loading: () => (
    <div className="p-8 text-center text-xs text-gray-400 bg-gray-50 rounded-xl border border-gray-200 animate-pulse">
      Loading rich text editor...
    </div>
  ),
});

export type TContentSectionType = "category" | "stores" | "product" | "brand";

export interface PageFaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface PageContentFormData {
  id?: string;
  _id?: string;
  contentType?: TContentSectionType;
  route: string;
  slug?: string;
  status: "Draft" | "Published" | "Review" | "Archived";
  metaTitle: string;
  metaDescription: string;
  metaKeywords: string;
  topContent: string;
  bottomTitle: string;
  bottomContent: string;
  faqs: PageFaqItem[];
  topCategories?: string[];
  relatedTitle?: string;
  topBrands?: string[];
  popularProducts?: any[];
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export const formatDateTimeDisplay = (date?: string | Date | null) => {
  if (!date) return "—";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "—";
  const day = String(d.getDate()).padStart(2, "0");
  const month = d.toLocaleDateString("en-GB", { month: "short" });
  const year = String(d.getFullYear()).slice(-2);
  const time = d.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  return `${day}-${month}-${year} ${time}`;
};

interface RouteOption {
  slug: string;
  display: string;
}

interface AddPageContentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: PageContentFormData) => void;
  initialData?: Partial<PageContentFormData> | null;
  availableRoutes?: { slug: string; name: string }[];
}

export default function AddPageContentModal({
  isOpen,
  onClose,
  onSave,
  initialData,
  availableRoutes,
}: AddPageContentModalProps) {
  const [contentType, setContentType] = useState<TContentSectionType>(
    initialData?.contentType || "category"
  );
  const [route, setRoute] = useState<string>(initialData?.route || "/category");
  const [slug, setSlug] = useState<string>(initialData?.slug || initialData?.route || "/category");
  const [status, setStatus] = useState<"Draft" | "Published" | "Review" | "Archived">(
    initialData?.status || "Draft"
  );
  const [metaTitle, setMetaTitle] = useState<string>(initialData?.metaTitle || "");
  const [metaDescription, setMetaDescription] = useState<string>(initialData?.metaDescription || "");
  const [metaKeywords, setMetaKeywords] = useState<string>(initialData?.metaKeywords || "");
  const [topContent, setTopContent] = useState<string>(initialData?.topContent || "");
  const [bottomTitle, setBottomTitle] = useState<string>(initialData?.bottomTitle || "");
  const [bottomContent, setBottomContent] = useState<string>(initialData?.bottomContent || "");
  const [faqs, setFaqs] = useState<PageFaqItem[]>(initialData?.faqs || []);
  const [topCategories, setTopCategories] = useState<string[]>(initialData?.topCategories || []);
  const [relatedTitle, setRelatedTitle] = useState<string>(initialData?.relatedTitle || "");
  const [relatedCategoryQuery, setRelatedCategoryQuery] = useState("");
  const [topBrands, setTopBrands] = useState<string[]>(initialData?.topBrands || []);
  const [popularProducts, setPopularProducts] = useState<any[]>(initialData?.popularProducts || []);

  const [routeSearchQuery, setRouteSearchQuery] = useState("");
  const [isRouteDropdownOpen, setIsRouteDropdownOpen] = useState(false);
  const routeDropdownRef = useRef<HTMLDivElement>(null);

  const [rawCategories, setRawCategories] = useState<Array<{ _id: string; name: string; slug: string }>>([]);
  const [rawBrands, setRawBrands] = useState<Array<{ _id: string; name: string; slug: string; logo?: string }>>([]);
  const [isBrandDropdownOpen, setIsBrandDropdownOpen] = useState(false);
  const [brandFilterQuery, setBrandFilterQuery] = useState("");
  const brandDropdownRef = useRef<HTMLDivElement>(null);

  const [categoryProducts, setCategoryProducts] = useState<Array<{ _id: string; name: string; urlSlug: string; brand?: string }>>([]);
  const [isProductDropdownOpen, setIsProductDropdownOpen] = useState(false);
  const [productFilterQuery, setProductFilterQuery] = useState("");
  const [isLoadingCategoryProducts, setIsLoadingCategoryProducts] = useState(false);
  const productDropdownRef = useRef<HTMLDivElement>(null);

  const [dynamicCategoryRoutes, setDynamicCategoryRoutes] = useState<RouteOption[]>([]);
  const [dynamicBrandRoutes, setDynamicBrandRoutes] = useState<RouteOption[]>([]);
  const [dynamicStoreRoutes, setDynamicStoreRoutes] = useState<RouteOption[]>([]);
  const [dynamicProductRoutes, setDynamicProductRoutes] = useState<RouteOption[]>([]);
  const [isLoadingRoutes, setIsLoadingRoutes] = useState(false);

  const [newFaqQuestion, setNewFaqQuestion] = useState("");
  const [newFaqAnswer, setNewFaqAnswer] = useState("");

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        routeDropdownRef.current &&
        !routeDropdownRef.current.contains(event.target as Node)
      ) {
        setIsRouteDropdownOpen(false);
      }
      if (
        brandDropdownRef.current &&
        !brandDropdownRef.current.contains(event.target as Node)
      ) {
        setIsBrandDropdownOpen(false);
      }
      if (
        productDropdownRef.current &&
        !productDropdownRef.current.contains(event.target as Node)
      ) {
        setIsProductDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
    setIsLoadingRoutes(true);

    Promise.allSettled([
      fetch(`${apiBase}/category?limit=500`)
        .then((r) => r.json())
        .then((res) => {
          const list = res?.data || (Array.isArray(res) ? res : []);
          if (Array.isArray(list) && list.length > 0) {
            const raw = list
              .filter((c: any) => c.slug || c.name)
              .map((c: any) => ({
                _id: String(c._id || c.id || ""),
                name: String(c.name || "Category"),
                slug: (c.slug || c.name.toLowerCase().replace(/\s+/g, "-")).replace(/^\//, ""),
              }))
              .sort((a: any, b: any) => a.name.localeCompare(b.name));
            setRawCategories(raw);

            const opts: RouteOption[] = [
              { slug: "/category", display: "Shop by Category (Main Directory – /category)" },
              ...raw.map((c) => ({
                slug: `/category/${c.slug}`,
                display: `${c.name} (/category/${c.slug})`,
              })),
            ];
            setDynamicCategoryRoutes(opts);
          }
        }),

      fetch(`${apiBase}/brand?compact=true`)
        .then((r) => r.json())
        .then((res) => {
          const list = res?.data || (Array.isArray(res) ? res : []);
          if (Array.isArray(list) && list.length > 0) {
            const rawB = list
              .filter((b: any) => b.slug || b.name)
              .map((b: any) => ({
                _id: String(b._id || b.id || ""),
                name: String(b.name || "Brand"),
                slug: (b.slug || b.name.toLowerCase().replace(/\s+/g, "-")).replace(/^\//, ""),
                logo: b.logo || b.image,
              }));
            setRawBrands(rawB);

            const opts: RouteOption[] = [
              { slug: "/brand", display: "All Brands Directory (/brand)" },
              ...rawB.map((b) => ({
                slug: `/brand/${b.slug}`,
                display: `${b.name} (/brand/${b.slug})`,
              })),
            ];
            setDynamicBrandRoutes(opts);
          }
        }),

      fetch(`${apiBase}/seller/all-sellers?compact=true&pagination=false`)
        .then((r) => r.json())
        .then((res) => {
          const list = res?.data || (Array.isArray(res) ? res : []);
          if (Array.isArray(list) && list.length > 0) {
            const opts: RouteOption[] = [
              { slug: "/stores", display: "All Stores Directory (/stores)" },
              ...list.map((s: any) => {
                const name = s?.brand?.name || s?.name || "Store";
                const sSlug = s?.brand?.slug || s?.slug || name.toLowerCase().replace(/\s+/g, "-");
                return {
                  slug: `/stores/${sSlug}`,
                  display: `${name} (/stores/${sSlug})`,
                };
              }),
            ];
            setDynamicStoreRoutes(opts);
          }
        }),

      fetch(`${apiBase}/product?limit=5000&compact=true`)
        .then((r) => r.json())
        .then((res) => {
          const list = res?.data?.data || res?.data || (Array.isArray(res) ? res : []);
          if (Array.isArray(list) && list.length > 0) {
            const opts: RouteOption[] = [
              { slug: "/products", display: "All Products Catalog (/products)" },
              ...list.map((p: any) => {
                const rawName = p.name || p.title || p.productName || "Product";
                const s = (
                  p.urlSlug ||
                  p.slug ||
                  rawName.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-_]/g, "") ||
                  p._id
                ).replace(/^\//, "");
                return {
                  slug: `/product/${s}`,
                  display: `${rawName} (/product/${s})`,
                };
              }),
            ];
            setDynamicProductRoutes(opts);
          }
        }),
    ]).finally(() => {
      setIsLoadingRoutes(false);
    });
  }, []);

  useEffect(() => {
    const isCategorySpecificRoute =
      contentType === "category" &&
      route.startsWith("/category/") &&
      route !== "/category";

    const isBrandSpecificRoute =
      contentType === "brand" &&
      route !== "/brand" &&
      route !== "brand";

    if (isCategorySpecificRoute || isBrandSpecificRoute) {
      const slug = isBrandSpecificRoute
        ? route.replace(/^\/brand\/?/, "").replace(/^\//, "").trim()
        : route.replace(/^\/category\/?/, "").trim();

      if (slug) {
        setIsLoadingCategoryProducts(true);
        const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
        const endpoint = isBrandSpecificRoute
          ? `${apiBase}/product/brand/${encodeURIComponent(slug)}?compact=true&limit=100`
          : `${apiBase}/product/category/${encodeURIComponent(slug)}?compact=true&limit=100`;

        fetch(endpoint)
          .then((r) => r.json())
          .then((res) => {
            const list = Array.isArray(res?.data)
              ? res.data
              : Array.isArray(res?.data?.products)
              ? res.data.products
              : [];
            if (list.length > 0) {
              setCategoryProducts(
                list.map((p: any) => ({
                  _id: String(p._id || p.id || ""),
                  name: String(p.name || p.title || "Product"),
                  urlSlug: String(p.urlSlug || p.slug || p._id || ""),
                  brand: typeof p.brand === "string" ? p.brand : p.brand?.name || "",
                }))
              );
            } else {
              fetch(`${apiBase}/product?limit=100&compact=true`)
                .then((r) => r.json())
                .then((allRes) => {
                  const allList =
                    allRes?.data?.data || allRes?.data || (Array.isArray(allRes) ? allRes : []);
                  setCategoryProducts(
                    allList.map((p: any) => ({
                      _id: String(p._id || p.id || ""),
                      name: String(p.name || p.title || "Product"),
                      urlSlug: String(p.urlSlug || p.slug || p._id || ""),
                      brand: typeof p.brand === "string" ? p.brand : p.brand?.name || "",
                    }))
                  );
                })
                .catch(() => {});
            }
          })
          .catch(() => {})
          .finally(() => {
            setIsLoadingCategoryProducts(false);
          });
      }
    }
  }, [route, contentType]);

  useEffect(() => {
    if (initialData) {
      setContentType(initialData.contentType || "category");
      const initRoute = initialData.route || "/category";
      setRoute(initRoute);
      setSlug(initialData.slug || initRoute);
      setStatus(initialData.status || "Draft");
      setMetaTitle(initialData.metaTitle || "");
      setMetaDescription(initialData.metaDescription || "");
      setMetaKeywords(initialData.metaKeywords || "");
      setTopContent(initialData.topContent || "");
      setBottomTitle(initialData.bottomTitle || "");
      setBottomContent(initialData.bottomContent || "");
      setFaqs(initialData.faqs || []);
      setTopCategories(initialData.topCategories || []);
      setRelatedTitle(initialData.relatedTitle || "");
      setTopBrands(initialData.topBrands || []);
      setPopularProducts(initialData.popularProducts || []);
    } else {
      setContentType("category");
      setRoute("/category");
      setSlug("/category");
      setStatus("Draft");
      setMetaTitle("");
      setMetaDescription("");
      setMetaKeywords("");
      setTopContent("");
      setBottomTitle("");
      setBottomContent("");
      setFaqs([]);
      setTopCategories([]);
      setRelatedTitle("");
      setTopBrands([]);
      setPopularProducts([]);
      setNewFaqQuestion("");
      setNewFaqAnswer("");
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const getRoutesForType = (): RouteOption[] => {
    switch (contentType) {
      case "category":
        if (dynamicCategoryRoutes.length > 0) return dynamicCategoryRoutes;
        if (availableRoutes && availableRoutes.length > 0) {
          return availableRoutes.map((r) => ({ slug: r.slug, display: r.name }));
        }
        return [{ slug: "/category", display: "/category (Main Category Directory)" }];
      case "stores":
        return dynamicStoreRoutes.length > 0
          ? dynamicStoreRoutes
          : [{ slug: "/stores", display: "/stores (All Stores Directory)" }];
      case "product":
        return dynamicProductRoutes.length > 0
          ? dynamicProductRoutes
          : [{ slug: "/products", display: "/products (All Products Catalog)" }];
      case "brand":
        return dynamicBrandRoutes.length > 0
          ? dynamicBrandRoutes
          : [{ slug: "/brand", display: "/brand (All Brands Directory)" }];
      default:
        return dynamicCategoryRoutes;
    }
  };

  const currentRoutes = getRoutesForType();

  const filteredRoutes = currentRoutes.filter((r) => {
    if (!routeSearchQuery.trim()) return true;
    const q = routeSearchQuery.toLowerCase().trim();
    const qNorm = q.replace(/[^a-z0-9]/g, "");
    const slugNorm = r.slug.toLowerCase().replace(/[^a-z0-9]/g, "");
    const displayNorm = r.display.toLowerCase().replace(/[^a-z0-9]/g, "");
    return (
      r.slug.toLowerCase().includes(q) ||
      r.display.toLowerCase().includes(q) ||
      (qNorm.length > 1 && (slugNorm.includes(qNorm) || displayNorm.includes(qNorm)))
    );
  });

  const handleContentTypeChange = (newType: TContentSectionType) => {
    setContentType(newType);
    const baseTypeRoute =
      newType === "category"
        ? "/category"
        : newType === "stores"
        ? "/stores"
        : newType === "product"
        ? "/product"
        : "/brand";
    setRoute(baseTypeRoute);
    setSlug(baseTypeRoute);
    setRouteSearchQuery("");
  };

  const handleSelectRoute = (selectedRoute: string) => {
    setRoute(selectedRoute);
    setSlug(selectedRoute);
    setIsRouteDropdownOpen(false);
    setRouteSearchQuery("");
  };

  const handleAddFaq = () => {
    if (!newFaqQuestion.trim() || !newFaqAnswer.trim()) {
      toast.error("Please enter both question and answer");
      return;
    }
    const newFaq: PageFaqItem = {
      id: `faq-${Date.now()}`,
      question: newFaqQuestion.trim(),
      answer: newFaqAnswer.trim(),
    };
    setFaqs([...faqs, newFaq]);
    setNewFaqQuestion("");
    setNewFaqAnswer("");
    toast.success("FAQ added");
  };

  const handleRemoveFaq = (id: string) => {
    setFaqs(faqs.filter((f) => f.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!route) {
      toast.error("Please select a route");
      return;
    }
    onSave({
      id: initialData?.id || `content-${Date.now()}`,
      _id: initialData?._id,
      contentType,
      route,
      slug: slug || route,
      status,
      metaTitle,
      metaDescription,
      metaKeywords,
      topContent,
      bottomTitle,
      bottomContent,
      faqs,
      topCategories,
      relatedTitle,
      topBrands,
      popularProducts,
    });
    onClose();
  };

  const selectedRouteObj = currentRoutes.find((r) => r.slug === route);
  const isMainCategoryRoute =
    contentType === "category" &&
    (route === "/category" || route === "category" || !route.replace(/^\/category\/?/, ""));
  const isMainBrandRoute =
    contentType === "brand" &&
    (route === "/brand" || route === "brand" || !route.replace(/^\/brand\/?/, ""));
  const isSpecificCategoryRoute =
    contentType === "category" &&
    !isMainCategoryRoute &&
    (route.startsWith("/category/") || route.startsWith("category/"));
  const isSpecificBrandRoute =
    contentType === "brand" &&
    !isMainBrandRoute;
  const currentCatSlug = route.replace(/^\/category\/?/, "").trim();
  const currentCategoryName =
    rawCategories.find((c) => c.slug === currentCatSlug)?.name ||
    currentCatSlug.replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
  const currentBrandSlug = route.replace(/^\/brand\/?/, "").replace(/^\//, "").trim();
  const currentBrandName =
    rawBrands.find((b) => b.slug === currentBrandSlug)?.name ||
    currentBrandSlug.replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
  const currentEntityName = isSpecificBrandRoute ? currentBrandName : currentCategoryName;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl max-h-[94vh] flex flex-col border border-gray-200 overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-white sticky top-0 z-20">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-bold text-gray-900 tracking-tight">
                {initialData?.id || (initialData as any)?._id ? "Edit Page Content" : "Add Page Content"}
              </h2>
              {initialData?.status && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-200">
                  {initialData.status}
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              Configure top &amp; bottom content, SEO metadata, and FAQ accordions for platform routes.
            </p>
            {(initialData?.createdAt || initialData?.updatedAt) && (
              <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px] text-gray-500">
                {initialData.createdAt && (
                  <span>
                    Created: <strong className="text-gray-700">{formatDateTimeDisplay(initialData.createdAt)}</strong>
                  </span>
                )}
                {initialData.updatedAt && (
                  <span>
                    Last Updated: <strong className="text-emerald-700">{formatDateTimeDisplay(initialData.updatedAt)}</strong>
                  </span>
                )}
              </div>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 rounded-lg p-1 hover:bg-gray-100 transition"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6 flex-1 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-gray-700">
                Type <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <select
                  value={contentType}
                  onChange={(e) => handleContentTypeChange(e.target.value as TContentSectionType)}
                  className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2.5 text-xs sm:text-sm text-gray-800 outline-none focus:ring-2 focus:ring-orange-500 appearance-none pr-8 cursor-pointer shadow-xs font-mono font-medium"
                >
                  <option value="category">/category</option>
                  <option value="stores">/stores</option>
                  <option value="product">/product</option>
                  <option value="brand">/brand</option>
                </select>
                <ChevronDown
                  size={16}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                />
              </div>
            </div>

            <div className="space-y-1.5" ref={routeDropdownRef}>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                  <span>Route ({currentRoutes.length})</span>
                  {isLoadingRoutes && <Loader2 size={12} className="animate-spin text-orange-500" />}
                  <span className="text-red-500">*</span>
                </label>
                <span className="text-[10px] text-gray-400 font-normal">Live API Data</span>
              </div>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsRouteDropdownOpen(!isRouteDropdownOpen)}
                  className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2.5 text-left text-xs sm:text-sm text-gray-800 outline-none focus:ring-2 focus:ring-orange-500 flex items-center justify-between shadow-xs font-mono font-medium hover:bg-gray-50 transition"
                >
                  <span className="truncate">
                    {selectedRouteObj ? selectedRouteObj.display : route || "Select route..."}
                  </span>
                  <ChevronDown
                    size={16}
                    className={`text-gray-400 shrink-0 transition-transform duration-150 ${
                      isRouteDropdownOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {isRouteDropdownOpen && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-gray-200 rounded-xl shadow-xl z-30 overflow-hidden animate-in fade-in zoom-in-95 duration-100">
                    <div className="p-2 border-b border-gray-100 bg-gray-50/80 sticky top-0">
                      <div className="relative flex items-center">
                        <Search size={14} className="absolute left-2.5 text-gray-400" />
                        <input
                          type="text"
                          value={routeSearchQuery}
                          onChange={(e) => setRouteSearchQuery(e.target.value)}
                          placeholder={`Search ${contentType} routes...`}
                          className="w-full bg-white border border-gray-200 rounded-lg pl-8 pr-7 py-1.5 text-xs text-gray-800 outline-none focus:ring-1 focus:ring-orange-500 shadow-xs"
                          autoFocus
                        />
                        {routeSearchQuery && (
                          <button
                            type="button"
                            onClick={() => setRouteSearchQuery("")}
                            className="absolute right-2 text-gray-400 hover:text-gray-600"
                          >
                            <X size={13} />
                          </button>
                        )}
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-gray-500 px-1 pt-1.5">
                        <span>
                          Showing all <strong>{filteredRoutes.length}</strong> matching routes
                        </span>
                        {isLoadingRoutes && <span className="text-orange-600 font-semibold">Updating...</span>}
                      </div>
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-gray-50 text-xs font-mono">
                      {filteredRoutes.length > 0 ? (
                        filteredRoutes.map((r) => {
                          const isSelected = r.slug === route;
                          return (
                            <button
                              key={r.slug}
                              type="button"
                              onClick={() => handleSelectRoute(r.slug)}
                              className={`w-full px-3 py-2 text-left flex items-center justify-between hover:bg-orange-50 transition cursor-pointer ${
                                isSelected ? "bg-orange-50 text-orange-900 font-bold" : "text-gray-700"
                              }`}
                            >
                              <span className="truncate">{r.display}</span>
                              {isSelected && (
                                <Check size={14} className="text-orange-600 shrink-0 ml-2" />
                              )}
                            </button>
                          );
                        })
                      ) : (
                        <div className="p-3 text-center text-xs text-gray-400">
                          <p>No matching routes found</p>
                          {routeSearchQuery.trim() && (
                            <button
                              type="button"
                              onClick={() => {
                                const customSlug = routeSearchQuery.toLowerCase().replace(/\s+/g, "-");
                                const fullCustom = `/${contentType}/${customSlug.replace(/^\//, "")}`;
                                handleSelectRoute(fullCustom);
                              }}
                              className="mt-1 text-xs text-orange-600 hover:underline font-semibold"
                            >
                              + Use &quot;{routeSearchQuery}&quot; as custom route
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-gray-700">Status</label>
              <div className="relative">
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2.5 text-xs sm:text-sm text-gray-800 outline-none focus:ring-2 focus:ring-orange-500 appearance-none pr-8 cursor-pointer shadow-xs"
                >
                  <option value="Draft">Draft</option>
                  <option value="Review">Review</option>
                  <option value="Published">Published</option>
                  <option value="Archived">Archived</option>
                </select>
                <ChevronDown
                  size={16}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                />
              </div>
            </div>
          </div>

          <div className="bg-gray-50/90 border border-gray-200 rounded-xl p-3.5 sm:p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                <Lock size={12} className="text-gray-400" />
                <span>Slug</span>
              </label>
              <span className="text-[11px] text-gray-400 font-medium">Auto-filled based on Route (Read-only)</span>
            </div>
            <div className="relative flex items-center">
              <input
                type="text"
                readOnly
                value={slug}
                placeholder="e.g. /category/abrasives"
                className="w-full bg-gray-100/90 border border-gray-200 rounded-lg px-3 py-2.5 text-xs sm:text-sm text-gray-800 outline-none cursor-not-allowed font-mono font-medium select-all"
              />
            </div>
          </div>

          <div className="bg-[#fafafa] border border-gray-200/90 rounded-xl p-4 sm:p-5 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-800">SEO Meta Tags</h3>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-gray-700">Meta Title</label>
              <input
                type="text"
                maxLength={60}
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                placeholder="Page title for search engines (max 60 chars)"
                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs sm:text-sm text-gray-800 outline-none focus:ring-2 focus:ring-orange-500 shadow-xs placeholder:text-gray-400"
              />
              <div className="text-right text-[11px] text-gray-400">{metaTitle.length}/60</div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-gray-700">Meta Description</label>
              <textarea
                rows={2}
                maxLength={160}
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                placeholder="Page description for search engines (max 160 chars)"
                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs sm:text-sm text-gray-800 outline-none focus:ring-2 focus:ring-orange-500 shadow-xs placeholder:text-gray-400"
              />
              <div className="text-right text-[11px] text-gray-400">{metaDescription.length}/160</div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-gray-700">Meta Keywords</label>
              <input
                type="text"
                maxLength={200}
                value={metaKeywords}
                onChange={(e) => setMetaKeywords(e.target.value)}
                placeholder="Comma-separated keywords"
                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs sm:text-sm text-gray-800 outline-none focus:ring-2 focus:ring-orange-500 shadow-xs placeholder:text-gray-400"
              />
              <div className="text-right text-[11px] text-gray-400">{metaKeywords.length}/200</div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-gray-800">Top Content</label>
              <span className="text-[11px] text-gray-500">Includes TOC generator, .docx import, table &amp; media support</span>
            </div>

            <RichTextEditor
              value={topContent}
              onChange={setTopContent}
              minHeight={250}
              placeholder="Content displayed at the top of the page..."
            />
            <div className="text-right text-[11px] text-gray-400">{topContent.length}/2000</div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-gray-800">Bottom Title</label>
            <input
              type="text"
              maxLength={200}
              value={bottomTitle}
              onChange={(e) => setBottomTitle(e.target.value)}
              placeholder="Title for bottom section"
              className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs sm:text-sm text-gray-800 outline-none focus:ring-2 focus:ring-orange-500 shadow-xs placeholder:text-gray-400"
            />
            <div className="text-right text-[11px] text-gray-400">{bottomTitle.length}/200</div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-gray-800">Bottom Content</label>
              <span className="text-[11px] text-gray-500">Includes TOC generator, .docx import, table &amp; media support</span>
            </div>

            <RichTextEditor
              value={bottomContent}
              onChange={setBottomContent}
              minHeight={350}
              placeholder="Content displayed at the bottom of the page..."
            />
            <div className="text-right text-[11px] text-gray-400">{bottomContent.length}/5000</div>
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-bold text-gray-900 tracking-tight">
              FAQs ({faqs.length})
            </h3>

            <div className="bg-[#fafafa] border border-gray-200/90 rounded-xl p-4 sm:p-5 space-y-3">
              <span className="block text-xs font-semibold text-gray-700">Add New FAQ</span>

              <input
                type="text"
                value={newFaqQuestion}
                onChange={(e) => setNewFaqQuestion(e.target.value)}
                placeholder="Question"
                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs sm:text-sm text-gray-800 outline-none focus:ring-2 focus:ring-orange-500 shadow-xs placeholder:text-gray-400"
              />

              <textarea
                rows={3}
                value={newFaqAnswer}
                onChange={(e) => setNewFaqAnswer(e.target.value)}
                placeholder="Answer"
                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs sm:text-sm text-gray-800 outline-none focus:ring-2 focus:ring-orange-500 shadow-xs placeholder:text-gray-400"
              />

              <button
                type="button"
                onClick={handleAddFaq}
                className="px-3.5 py-1.5 bg-white hover:bg-gray-50 text-gray-800 text-xs font-semibold rounded-lg border border-gray-300 inline-flex items-center gap-1.5 shadow-xs transition"
              >
                <Plus size={13} /> Add FAQ
              </button>
            </div>

            {faqs.length > 0 && (
              <div className="space-y-2 pt-1">
                {faqs.map((faq, idx) => (
                  <div
                    key={faq.id || idx}
                    className="p-3 bg-white border border-gray-200 rounded-lg flex items-start justify-between gap-3 shadow-xs"
                  >
                    <div className="space-y-1 text-xs flex-1">
                      <p className="font-bold text-gray-900">
                        Q{idx + 1}: {faq.question}
                      </p>
                      <p className="text-gray-600">{faq.answer}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveFaq(faq.id)}
                      className="text-gray-400 hover:text-red-500 p-1"
                      title="Delete FAQ"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SECTION 1: When route is /category or /brand -> Show Top Brands dropdown (max 16) */}
          {(isMainCategoryRoute || isMainBrandRoute) && (
            <div className="space-y-3 pt-3 border-t border-gray-200" ref={brandDropdownRef}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-gray-900 tracking-tight flex items-center gap-1.5">
                    <span>Top Brands (Featured Below FAQ)</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-orange-100 text-orange-800 border border-orange-200">
                      {topBrands.length} / 16 Selected
                    </span>
                  </h3>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    Select up to 16 brands to feature in the directory below the FAQs on {route}.
                  </p>
                </div>

                {topBrands.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setTopBrands([])}
                    className="text-[11px] text-red-600 hover:text-red-700 font-semibold hover:underline"
                  >
                    Clear All ({topBrands.length})
                  </button>
                )}
              </div>

              {/* Selected Brand Chips */}
              {topBrands.length > 0 && (
                <div className="flex flex-wrap gap-1.5 p-2.5 bg-orange-50/50 border border-orange-200/80 rounded-xl max-h-32 overflow-y-auto">
                  {topBrands.map((slug) => {
                    const brandObj = rawBrands.find((b) => b.slug === slug || b._id === slug);
                    const label = brandObj?.name || slug;
                    return (
                      <span
                        key={slug}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-orange-200 text-xs font-medium text-gray-800 shadow-2xs"
                      >
                        <span className="truncate max-w-[160px]">{label}</span>
                        <button
                          type="button"
                          onClick={() => setTopBrands(topBrands.filter((s) => s !== slug))}
                          className="text-gray-400 hover:text-red-600 ml-0.5 p-0.5"
                          title="Remove brand"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}

              {/* Brands Dropdown Toggle & Menu */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsBrandDropdownOpen(!isBrandDropdownOpen)}
                  className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2.5 text-left text-xs sm:text-sm text-gray-800 outline-none focus:ring-2 focus:ring-orange-500 flex items-center justify-between shadow-xs font-medium hover:bg-gray-50 transition"
                >
                  <span className="truncate text-gray-700">
                    {topBrands.length > 0
                      ? `${topBrands.length} brands checked (Click to manage)...`
                      : "Click to select brands (max 16)..."}
                  </span>
                  <ChevronDown
                    size={16}
                    className={`text-gray-400 shrink-0 transition-transform duration-150 ${
                      isBrandDropdownOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {isBrandDropdownOpen && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-gray-200 rounded-xl shadow-xl z-30 overflow-hidden animate-in fade-in zoom-in-95 duration-100">
                    <div className="p-2 border-b border-gray-100 bg-gray-50/80 sticky top-0 z-10">
                      <div className="relative flex items-center">
                        <Search size={14} className="absolute left-2.5 text-gray-400" />
                        <input
                          type="text"
                          value={brandFilterQuery}
                          onChange={(e) => setBrandFilterQuery(e.target.value)}
                          placeholder="Search brands..."
                          className="w-full bg-white border border-gray-200 rounded-lg pl-8 pr-7 py-1.5 text-xs text-gray-800 outline-none focus:ring-1 focus:ring-orange-500 shadow-xs"
                          autoFocus
                        />
                        {brandFilterQuery && (
                          <button
                            type="button"
                            onClick={() => setBrandFilterQuery("")}
                            className="absolute right-2 text-gray-400 hover:text-gray-600"
                          >
                            <X size={13} />
                          </button>
                        )}
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-gray-500 px-1 pt-1.5">
                        <span>
                          {topBrands.length >= 16 ? (
                            <strong className="text-amber-600">Max limit of 16 reached</strong>
                          ) : (
                            <span>
                              Can select <strong>{16 - topBrands.length}</strong> more
                            </span>
                          )}
                        </span>
                        <span>{rawBrands.length} total brands</span>
                      </div>
                    </div>

                    <div className="max-h-60 overflow-y-auto divide-y divide-gray-50 text-xs">
                      {rawBrands
                        .filter((b) => {
                          if (!brandFilterQuery.trim()) return true;
                          const q = brandFilterQuery.toLowerCase().trim();
                          return (
                            b.name.toLowerCase().includes(q) ||
                            b.slug.toLowerCase().includes(q)
                          );
                        })
                        .map((brand) => {
                          const isChecked =
                            topBrands.includes(brand.slug) || topBrands.includes(brand._id);
                          return (
                            <label
                              key={brand._id || brand.slug}
                              className={`w-full px-3 py-2 text-left flex items-center justify-between hover:bg-orange-50/70 transition cursor-pointer ${
                                isChecked ? "bg-orange-50/50 font-medium text-orange-950" : "text-gray-700"
                              }`}
                            >
                              <div className="flex items-center gap-2.5 truncate flex-1 mr-2">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => {
                                    if (isChecked) {
                                      setTopBrands(
                                        topBrands.filter((s) => s !== brand.slug && s !== brand._id)
                                      );
                                    } else {
                                      if (topBrands.length >= 16) {
                                        toast.error("Maximum 16 brands can be selected");
                                        return;
                                      }
                                      setTopBrands([...topBrands, brand.slug]);
                                    }
                                  }}
                                  className="w-4 h-4 text-orange-600 rounded border-gray-300 focus:ring-orange-500 cursor-pointer accent-orange-600"
                                />
                                <span className="truncate">{brand.name}</span>
                              </div>
                              <span className="text-[10px] text-gray-400 font-mono shrink-0">
                                /{brand.slug}
                              </span>
                            </label>
                          );
                        })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SECTION 2: When route is /category/[slug] OR /brand/[slug] (Specific Route) -> Show Popular Products dropdown (max 16) */}
          {(isSpecificCategoryRoute || isSpecificBrandRoute) && (
            <div className="space-y-3 pt-3 border-t border-gray-200" ref={productDropdownRef}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-gray-900 tracking-tight flex items-center gap-1.5">
                    <span>Popular {currentEntityName} Products &amp; Direct Specifications</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-orange-100 text-orange-800 border border-orange-200">
                      {popularProducts.length} / 16 Selected
                    </span>
                  </h3>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    Select up to 16 products to display in the Popular Products &amp; Direct Specifications section.
                  </p>
                </div>

                {popularProducts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setPopularProducts([])}
                    className="text-[11px] text-red-600 hover:text-red-700 font-semibold hover:underline"
                  >
                    Clear All ({popularProducts.length})
                  </button>
                )}
              </div>

              {/* Selected Product Chips */}
              {popularProducts.length > 0 && (
                <div className="flex flex-wrap gap-1.5 p-2.5 bg-orange-50/50 border border-orange-200/80 rounded-xl max-h-32 overflow-y-auto">
                  {popularProducts.map((p, idx) => {
                    const title = typeof p === "string" ? p : p.name || p.title || `Product ${idx + 1}`;
                    const brand = typeof p === "object" ? p.brand : "";
                    const keyId = typeof p === "object" ? p._id || p.urlSlug || idx : p;
                    return (
                      <span
                        key={keyId}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-orange-200 text-xs font-medium text-gray-800 shadow-2xs"
                      >
                        <span className="truncate max-w-[180px]">
                          {title} {brand ? `(${brand})` : ""}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setPopularProducts(
                              popularProducts.filter((item) => {
                                const itemId = typeof item === "string" ? item : item._id || item.urlSlug;
                                return itemId !== keyId;
                              })
                            )
                          }
                          className="text-gray-400 hover:text-red-600 ml-0.5 p-0.5"
                          title="Remove product"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}

              {/* Products Dropdown Toggle & Menu */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsProductDropdownOpen(!isProductDropdownOpen)}
                  className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2.5 text-left text-xs sm:text-sm text-gray-800 outline-none focus:ring-2 focus:ring-orange-500 flex items-center justify-between shadow-xs font-medium hover:bg-gray-50 transition"
                >
                  <span className="truncate text-gray-700">
                    {isLoadingCategoryProducts ? (
                      <span className="flex items-center gap-1.5 text-orange-600">
                        <Loader2 size={13} className="animate-spin" /> Loading products for {currentEntityName}...
                      </span>
                    ) : popularProducts.length > 0 ? (
                      `${popularProducts.length} products checked (Click to manage)...`
                    ) : (
                      `Click to select products for ${currentEntityName} (max 16)...`
                    )}
                  </span>
                  <ChevronDown
                    size={16}
                    className={`text-gray-400 shrink-0 transition-transform duration-150 ${
                      isProductDropdownOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {isProductDropdownOpen && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-gray-200 rounded-xl shadow-xl z-30 overflow-hidden animate-in fade-in zoom-in-95 duration-100">
                    <div className="p-2 border-b border-gray-100 bg-gray-50/80 sticky top-0 z-10">
                      <div className="relative flex items-center">
                        <Search size={14} className="absolute left-2.5 text-gray-400" />
                        <input
                          type="text"
                          value={productFilterQuery}
                          onChange={(e) => setProductFilterQuery(e.target.value)}
                          placeholder={`Search ${currentEntityName} products...`}
                          className="w-full bg-white border border-gray-200 rounded-lg pl-8 pr-7 py-1.5 text-xs text-gray-800 outline-none focus:ring-1 focus:ring-orange-500 shadow-xs"
                          autoFocus
                        />
                        {productFilterQuery && (
                          <button
                            type="button"
                            onClick={() => setProductFilterQuery("")}
                            className="absolute right-2 text-gray-400 hover:text-gray-600"
                          >
                            <X size={13} />
                          </button>
                        )}
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-gray-500 px-1 pt-1.5">
                        <span>
                          {popularProducts.length >= 16 ? (
                            <strong className="text-amber-600">Max limit of 16 reached</strong>
                          ) : (
                            <span>
                              Can select <strong>{16 - popularProducts.length}</strong> more
                            </span>
                          )}
                        </span>
                        <span>{categoryProducts.length} category products loaded</span>
                      </div>
                    </div>

                    <div className="max-h-64 overflow-y-auto divide-y divide-gray-50 text-xs">
                      {categoryProducts.length === 0 ? (
                        <div className="p-4 text-center text-xs text-gray-400">
                          {isLoadingCategoryProducts ? "Loading products..." : `No products found for ${currentCategoryName}`}
                        </div>
                      ) : (
                        categoryProducts
                          .filter((p) => {
                            if (!productFilterQuery.trim()) return true;
                            const q = productFilterQuery.toLowerCase().trim();
                            return (
                              p.name.toLowerCase().includes(q) ||
                              (p.brand && p.brand.toLowerCase().includes(q)) ||
                              p.urlSlug.toLowerCase().includes(q)
                            );
                          })
                          .map((prod) => {
                            const isChecked = popularProducts.some((item) => {
                              if (typeof item === "string") {
                                return item === prod._id || item === prod.urlSlug;
                              }
                              return item._id === prod._id || item.urlSlug === prod.urlSlug;
                            });

                            return (
                              <label
                                key={prod._id || prod.urlSlug}
                                className={`w-full px-3 py-2 text-left flex items-center justify-between hover:bg-orange-50/70 transition cursor-pointer ${
                                  isChecked ? "bg-orange-50/50 font-medium text-orange-950" : "text-gray-700"
                                }`}
                              >
                                <div className="flex items-center gap-2.5 truncate flex-1 mr-2">
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => {
                                      if (isChecked) {
                                        setPopularProducts(
                                          popularProducts.filter((item) => {
                                            const itemId =
                                              typeof item === "string" ? item : item._id || item.urlSlug;
                                            return itemId !== prod._id && itemId !== prod.urlSlug;
                                          })
                                        );
                                      } else {
                                        if (popularProducts.length >= 16) {
                                          toast.error("Maximum 16 products can be selected");
                                          return;
                                        }
                                        setPopularProducts([
                                          ...popularProducts,
                                          {
                                            _id: prod._id,
                                            name: prod.name,
                                            urlSlug: prod.urlSlug,
                                            brand: prod.brand,
                                          },
                                        ]);
                                      }
                                    }}
                                    className="w-4 h-4 text-orange-600 rounded border-gray-300 focus:ring-orange-500 cursor-pointer accent-orange-600"
                                  />
                                  <div className="truncate">
                                    <span className="truncate block font-medium">{prod.name}</span>
                                    {prod.brand && (
                                      <span className="text-[10px] text-gray-500 block">
                                        Brand: {prod.brand}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <span className="text-[10px] text-gray-400 font-mono shrink-0">
                                  /{prod.urlSlug}
                                </span>
                              </label>
                            );
                          })
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SECTION 3: When route is /category/[slug] -> Related categories block shown below the FAQ (max 8) */}
          {isSpecificCategoryRoute && (
            <div className="space-y-3 pt-3 border-t border-gray-200">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-gray-900 tracking-tight flex items-center gap-1.5">
                    <span>Related Categories</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-orange-100 text-orange-800 border border-orange-200">
                      {topCategories.length} / 8 Selected
                    </span>
                  </h3>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    Shown as linked cards at the bottom of the {currentCategoryName} page. Leave empty to use the default links.
                  </p>
                </div>
                {topCategories.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setTopCategories([])}
                    className="text-[11px] text-red-600 hover:text-red-700 font-semibold hover:underline"
                  >
                    Clear All ({topCategories.length})
                  </button>
                )}
              </div>

              <input
                type="text"
                value={relatedTitle}
                onChange={(e) => setRelatedTitle(e.target.value)}
                placeholder="Section heading, e.g. Related Soldering & Electronics Tools"
                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs sm:text-sm text-gray-800 outline-none focus:ring-2 focus:ring-orange-500 shadow-xs"
              />

              {topCategories.length > 0 && (
                <div className="flex flex-wrap gap-1.5 p-2.5 bg-orange-50/50 border border-orange-200/80 rounded-xl">
                  {topCategories.map((catSlug) => (
                    <span
                      key={catSlug}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-orange-200 text-xs font-medium text-gray-800 shadow-2xs"
                    >
                      {rawCategories.find((c) => c.slug === catSlug)?.name || catSlug}
                      <button
                        type="button"
                        onClick={() => setTopCategories(topCategories.filter((s) => s !== catSlug))}
                        className="text-gray-400 hover:text-red-600 ml-0.5 p-0.5"
                        title="Remove category"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="border border-gray-200 rounded-xl overflow-hidden">
                <div className="p-2 border-b border-gray-100 bg-gray-50/80">
                  <div className="relative flex items-center">
                    <Search size={14} className="absolute left-2.5 text-gray-400" />
                    <input
                      type="text"
                      value={relatedCategoryQuery}
                      onChange={(e) => setRelatedCategoryQuery(e.target.value)}
                      placeholder="Search categories..."
                      className="w-full bg-white border border-gray-200 rounded-lg pl-8 pr-3 py-1.5 text-xs text-gray-800 outline-none focus:ring-1 focus:ring-orange-500 shadow-xs"
                    />
                  </div>
                </div>
                <div className="max-h-48 overflow-y-auto divide-y divide-gray-50 text-xs">
                  {rawCategories
                    .filter((c) => c.slug !== currentCatSlug)
                    .filter((c) => {
                      const q = relatedCategoryQuery.toLowerCase().trim();
                      return !q || c.name.toLowerCase().includes(q) || c.slug.includes(q);
                    })
                    .map((c) => {
                      const isChecked = topCategories.includes(c.slug);
                      return (
                        <label
                          key={c.slug}
                          className={`w-full px-3 py-2 flex items-center gap-2.5 hover:bg-orange-50/70 transition cursor-pointer ${
                            isChecked ? "bg-orange-50/50 font-medium text-orange-950" : "text-gray-700"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              if (isChecked) {
                                setTopCategories(topCategories.filter((s) => s !== c.slug));
                              } else if (topCategories.length >= 8) {
                                toast.error("Maximum 8 categories can be selected");
                              } else {
                                setTopCategories([...topCategories, c.slug]);
                              }
                            }}
                            className="w-4 h-4 rounded border-gray-300 cursor-pointer accent-orange-600"
                          />
                          <span className="truncate flex-1">{c.name}</span>
                          <span className="text-[10px] text-gray-400 font-mono shrink-0">/{c.slug}</span>
                        </label>
                      );
                    })}
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200 sticky bottom-0 bg-white z-10">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-lg border border-gray-300 text-xs sm:text-sm font-semibold text-gray-700 hover:bg-gray-100 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 rounded-lg bg-gradient-to-r from-[#F6550C] to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white text-xs sm:text-sm font-bold shadow-sm shadow-orange-500/20 transition"
            >
              {initialData?.id ? "Update Content" : "Create Content"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
