"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { toast } from "react-hot-toast";
import {
  Globe,
  HelpCircle,
  Plus,
  Search,
  ExternalLink,
  Edit3,
  Trash2,
  Copy,
  Check,
  SlidersHorizontal,
  Filter,
  ArrowUpDown,
  Folder,
  Tag,
  Store,
  Package,
  Clock,
  AlertTriangle,
  X,
  FileText,
  Download,
} from "lucide-react";
import WithAuth from "@/lib/utils/withAuth";
import { marketingApi, getAccessToken } from "../lib/marketingApi";
import { getClientCsrfToken } from "@/app/lib/AuthSessionBootstrap";
import AddPageContentModal, {
  PageContentFormData,
  formatDateTimeDisplay,
} from "./AddPageContentModal";
import {
  PageContentData,
  loadPageContent,
  savePageContent,
} from "./contentData";

const STATUS_CONFIG: Record<
  string,
  { bg: string; text: string; border: string; dot: string }
> = {
  Published: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
    dot: "bg-emerald-500",
  },
  published: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
    dot: "bg-emerald-500",
  },
  Review: {
    bg: "bg-blue-50",
    text: "text-blue-700",
    border: "border-blue-200",
    dot: "bg-blue-500",
  },
  review: {
    bg: "bg-blue-50",
    text: "text-blue-700",
    border: "border-blue-200",
    dot: "bg-blue-500",
  },
  Draft: {
    bg: "bg-slate-100",
    text: "text-slate-700",
    border: "border-slate-200",
    dot: "bg-slate-400",
  },
  draft: {
    bg: "bg-slate-100",
    text: "text-slate-700",
    border: "border-slate-200",
    dot: "bg-slate-400",
  },
  Archived: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
    dot: "bg-amber-500",
  },
  archived: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
    dot: "bg-amber-500",
  },
};

const DEFAULT_ROUTE_OPTIONS = [
  { slug: "/category", name: "/category (Shop by Category Directory)" },
  { slug: "/brand", name: "/brand (All Brands Directory)" },
  { slug: "/products", name: "/products (All Products Catalog)" },
  { slug: "/stores", name: "/stores (Verified Stores Directory)" },
  { slug: "/blog", name: "/blog (Industry Insights & Blog)" },
  { slug: "/request-quote", name: "/request-quote (Bulk Inquiry & RFQ)" },
  { slug: "/category/power-tools", name: "/category/power-tools (Power Tools)" },
  { slug: "/category/drill-machines", name: "/category/drill-machines (Drill Machines)" },
  { slug: "/category/multimeter", name: "/category/multimeter (Digital Multimeter)" },
  { slug: "/category/test-probes-leads", name: "/category/test-probes-leads (Test Probes & Leads)" },
  { slug: "/category/dft-coating-thickness-colorimeter-gloss-meter", name: "/category/dft-coating-thickness-colorimeter-gloss-meter (DFT Coating & Gloss Meter)" },
  { slug: "/category/distance-leveling-instruments", name: "/category/distance-leveling-instruments (Distance & Leveling Instruments)" },
  { slug: "/category/heavy-duty-multi-pin-connectors", name: "/category/heavy-duty-multi-pin-connectors (Heavy Duty Multi Pin Connectors)" },
  { slug: "/category/polyamide-rigid-flexible-conduits", name: "/category/polyamide-rigid-flexible-conduits (Polyamide Rigid & Flexible Conduits)" },
  { slug: "/category/spirit-levels-and-inclinometers", name: "/category/spirit-levels-and-inclinometers (Spirit Levels & Inclinometers)" },
  { slug: "/category/bosch-spare-parts", name: "/category/bosch-spare-parts (Bosch Spare Parts)" },
  { slug: "/category/safety-equipment", name: "/category/safety-equipment (Safety & PPE)" },
  { slug: "/category/electrical", name: "/category/electrical (Electrical & Wiring)" },
  { slug: "/category/hand-tools", name: "/category/hand-tools (Hand Tools & Hardware)" },
  { slug: "/category/testing-instruments", name: "/category/testing-instruments (Testing & Diagnostics)" },
  { slug: "/category/lubricants", name: "/category/lubricants (Industrial Lubricants)" },
  { slug: "/category/welding-soldering", name: "/category/welding-soldering (Welding & Soldering)" },
  { slug: "/category/pumps-motors", name: "/category/pumps-motors (Pumps & Motors)" },
];

const INITIAL_PAGE_CONTENTS: PageContentFormData[] = [
  {
    id: "pc-1",
    route: "/category",
    contentType: "category",
    status: "Published",
    metaTitle: "Shop by Category – Optima Connect | Tools, Hardware & More",
    metaDescription: "Browse all product categories on Optima Connect – industrial tools, hardware, safety equipment, home essentials, and more. Find what you need, fast.",
    metaKeywords: "industrial tools, power tools, safety equipment, b2b marketplace india",
    topContent: "Find the right tools, hardware, safety gear, and industrial equipment from India's trusted multi-vendor marketplace. Explore an expansive directory of active categories curated for procurement professionals, industrial engineers, contractors, and DIY experts. Sourced directly from verified manufacturers, distributors, and dealers on our registered stores.",
    bottomTitle: "Directory Overview & Procurement Summary",
    bottomContent: "Optima Connect's Category Directory is a structured index of certified industrial products, tools, and hardware. We compile every taxonomy entry based on strict stock checks and verified availability.",
    faqs: [
      {
        id: "f-1",
        question: "What is the best way to buy industrial tools in bulk?",
        answer: "The best way to buy industrial tools in bulk is to navigate to the specific category on Optima Connect, filter by verified sellers, and use the 'Request Quote' form to negotiate direct contract pricing with manufacturers.",
      },
      {
        id: "f-2",
        question: "How do I verify if a product meets Indian safety standards?",
        answer: "You can verify safety standards by checking the product details for the ISI/BIS certification number on the official BIS portal.",
      },
      {
        id: "f-3",
        question: "Should I choose OEM brands or local alternatives for commercial projects?",
        answer: "For commercial projects, choose OEM brands or certified sellers on Optima Connect with manufacturer warranties and compliance documentation.",
      },
    ],
  },
  {
    id: "pc-2",
    route: "/category/power-tools",
    contentType: "category",
    status: "Published",
    metaTitle: "Power Tools – Heavy Duty & Industrial Grade | Optima Connect",
    metaDescription: "Explore heavy-duty power tools for fabrication, construction, and automotive workshops. High-torque cordless & corded models with OEM warranties.",
    metaKeywords: "power tools, industrial drills, angle grinders, cordless tools",
    topContent: "Explore high-performance power tools engineered for industrial fabrication, construction, woodworking, and automotive workshops. Featuring brushless motor technology, variable speed controls, and ergonomic anti-vibration grips from India's verified manufacturers.",
    bottomTitle: "Power Tool Safety & Sourcing Standards",
    bottomContent: "All heavy-duty power tools are manufactured under ISO 9001 quality systems and tested for electrical safety compliant with IS/IEC 60745 standards.",
    faqs: [
      {
        id: "pt-f-1",
        question: "What is the warranty period for industrial power tools?",
        answer: "Most power tools listed on Optima Connect come with a 6-month to 2-year manufacturer warranty covering motor and electrical defects.",
      },
      {
        id: "pt-f-2",
        question: "Are spare carbon brushes and chucks available?",
        answer: "Yes, verified sellers stock authentic replacement parts including carbon brushes, keyless chucks, switch assemblies, and gearboxes.",
      },
    ],
  },
  {
    id: "pc-3",
    route: "/category/safety-equipment",
    contentType: "category",
    status: "Draft",
    metaTitle: "Safety Equipment & Industrial PPE | Optima Connect India",
    metaDescription: "Buy certified personal protective equipment (PPE), safety helmets, industrial safety shoes, and high-visibility jackets.",
    metaKeywords: "safety gear, ppe kit, safety shoes, industrial safety helmets",
    topContent: "Comprehensive personal protective equipment (PPE), hazard warning signage, fall protection harnesses, and fire prevention gear. Certified for construction sites, chemical processing plants, welding bays, and manufacturing facilities.",
    bottomTitle: "Occupational Health & Safety Verification",
    bottomContent: "All safety gear complies with DGFASLI guidelines and Bureau of Indian Standards mandates with NABL test certificates available.",
    faqs: [
      {
        id: "ppe-f-1",
        question: "How do I know if safety helmets and shoes are genuine IS certified?",
        answer: "Genuine safety helmets and boots have the ISI mark permanently embossed alongside the standard number (IS 2925 / IS 15298) and manufacturer CM/L license number.",
      },
    ],
  },
  {
    id: "pc-test-probes-leads",
    _id: "6ab6e66138c118ec22de7aff",
    route: "/category/test-probes-leads",
    contentType: "category",
    status: "Published",
    metaTitle: "Test Probes & Leads Online at Best Price | Optima Connect",
    metaDescription: "Buy industrial Test Probes & Leads online in India at wholesale rates on Optima Connect. Browse Fluke, UNI-T, Hantek & MetroQ test leads with GST invoice.",
    metaKeywords: "test probes, test leads, multimeter leads, oscilloscope probe, fluke tl71, uni-t test leads",
    topContent: "Explore heavy-duty and precision test probes & leads for multimeters, oscilloscopes, and electrical test instruments. Compatible with industrial calibration benches, automotive diagnostics, and commercial testing.",
    bottomTitle: "Buying Guide for Test Probes & Leads",
    bottomContent: "Optima Connect offers certified test leads and high-voltage probes compliant with IEC/CAT III and CAT IV safety standards. Sourced directly from verified OEM distributors.",
    faqs: [
      {
        id: "faq-tpl-1",
        question: "What is the difference between test probes and test leads?",
        answer: "Test leads are insulated cables with plugs and tips, mainly used with multimeters and electrical testers. Test probes usually mean oscilloscope probes, which have a BNC connector and are made for signals and bandwidth."
      },
      {
        id: "faq-tpl-2",
        question: "How do I choose an oscilloscope probe?",
        answer: "Match the probe bandwidth to your oscilloscope (the probe should be equal to or higher), and check the attenuation ratio (x1/x10), the BNC connector and the voltage rating."
      }
    ],
  },
];

type TSurfaceFilter = "all" | "category" | "brand" | "stores" | "product" | "other";
type TSortOption = "updated-desc" | "created-desc" | "route-asc" | "route-desc" | "title-asc" | "faqs-desc";

const ContentPage = () => {
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [editingContent, setEditingContent] = useState<PageContentFormData | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PageContentFormData | null>(null);

  const [routeOptions, setRouteOptions] = useState<{ slug: string; name: string }[]>(DEFAULT_ROUTE_OPTIONS);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [surfaceFilter, setSurfaceFilter] = useState<TSurfaceFilter>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<TSortOption>("updated-desc");

  const [copiedRoute, setCopiedRoute] = useState<string | null>(null);

  // Export modal state
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportRouteTypes, setExportRouteTypes] = useState({
    category: true, brand: true, stores: true, product: true, other: true,
  });
  const [exportFields, setExportFields] = useState<Record<string, boolean>>({
    route: true,
    metaTitle: true,
    metaDescription: true,
    metaKeywords: true,
    topContent: true,
    bottomTitle: true,
    bottomContent: true,
    faqs: true,
    status: true,
    createdAt: true,
    updatedAt: true,
  });

  const EXPORT_FIELD_LABELS: Record<string, string> = {
    route: "Route",
    metaTitle: "Meta Title",
    metaDescription: "Meta Description",
    metaKeywords: "Meta Keywords",
    topContent: "Top Content",
    bottomTitle: "Bottom Title",
    bottomContent: "Bottom Content",
    faqs: "FAQs (Count + Q&A)",
    status: "Status",
    createdAt: "Created Date",
    updatedAt: "Updated Date",
  };

  const handleExport = async () => {
    const selectedFields = Object.keys(exportFields).filter((k) => exportFields[k]);
    if (selectedFields.length === 0) {
      toast.error("Please select at least one field to export.");
      return;
    }
    const rowsToExport = filteredContents.filter(
      (item) => exportRouteTypes[getSurfaceType(item.route) as keyof typeof exportRouteTypes] ?? true
    );
    if (rowsToExport.length === 0) {
      toast.error("No rows match the selected route types.");
      return;
    }

    const ExcelJS = (await import("exceljs")).default;
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Page Contents");

    // Build header row
    const headers = selectedFields.map((f) => EXPORT_FIELD_LABELS[f]);
    sheet.addRow(headers);

    // Style header
    const headerRow = sheet.getRow(1);
    headerRow.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF6550C" } };
      cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
      cell.border = {
        bottom: { style: "thin", color: { argb: "FFD1D5DB" } },
        right: { style: "thin", color: { argb: "FFD1D5DB" } },
      };
    });
    headerRow.height = 24;

    // Add data rows
    rowsToExport.forEach((item) => {
      const row: any[] = selectedFields.map((field) => {
        if (field === "faqs") {
          const count = item.faqs?.length || 0;
          if (count === 0) return "No FAQs";
          return item.faqs!.map((f, i) => `Q${i + 1}: ${f.question}\nA${i + 1}: ${f.answer}`).join("\n\n");
        }
        if (field === "topContent" || field === "bottomContent") {
          return stripHtml((item as any)[field] || "");
        }
        return (item as any)[field] || "";
      });
      const dataRow = sheet.addRow(row);
      dataRow.eachCell((cell) => {
        cell.alignment = { vertical: "top", wrapText: true };
        cell.border = {
          bottom: { style: "thin", color: { argb: "FFF3F4F6" } },
          right: { style: "thin", color: { argb: "FFF3F4F6" } },
        };
      });
    });

    // Set column widths
    sheet.columns.forEach((col, i) => {
      const field = selectedFields[i];
      const widths: Record<string, number> = {
        route: 35, metaTitle: 45, metaDescription: 55, metaKeywords: 40,
        topContent: 60, bottomTitle: 40, bottomContent: 60, faqs: 70,
        status: 15, createdAt: 22, updatedAt: 22,
      };
      col.width = widths[field] || 30;
    });

    // Download
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `page-contents-${new Date().toISOString().slice(0, 10)}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${rowsToExport.length} record${rowsToExport.length !== 1 ? "s" : ""} to Excel`);
    setShowExportModal(false);
  };

  const [pageContents, setPageContents] = useState<PageContentFormData[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved =
          localStorage.getItem("optima_all_page_contents") ||
          localStorage.getItem("optima_page_contents");
        if (saved) return JSON.parse(saved);
      } catch {}
    }
    return INITIAL_PAGE_CONTENTS;
  });

  const saveAllPageContents = (list: PageContentFormData[]) => {
    setPageContents(list);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("optima_all_page_contents", JSON.stringify(list));
        localStorage.setItem("optima_page_contents", JSON.stringify(list));
      } catch {}
    }
  };

  const loadDataFromBackend = async () => {
    setIsRefreshing(true);
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
    try {
      let data: PageContentFormData[] | null = null;
      try {
        const res = await marketingApi.get("/page-content");
        if (res.data?.success && Array.isArray(res.data.data) && res.data.data.length > 0) {
          data = res.data.data;
        }
      } catch {
        // Fallback to fetch
      }

      if (!data) {
        let csrf = "";
        try { csrf = getClientCsrfToken(); } catch {}
        const token = getAccessToken();
        const res = await fetch(`${apiBase}/marketing/page-content`, {
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(csrf ? { "X-CSRF-Token": decodeURIComponent(csrf) } : {}),
          },
        });
        const json = await res.json();
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          data = json.data;
        }
      }

      if (data && data.length > 0) {
        setPageContents(data);
        saveAllPageContents(data);
      }
    } catch {
      // Fallback to local storage silently
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadDataFromBackend();
  }, []);

  useEffect(() => {
    const fetchCategoryList = async () => {
      try {
        const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
        // Fetch all categories (up to 500)
        let list: any[] = [];
        try {
          const res = await fetch(`${apiBase}/category?limit=500`);
          if (res.ok) {
            const json = await res.json();
            if (Array.isArray(json.data) && json.data.length > 0) {
              list = json.data;
            }
          }
        } catch {}

        if (list.length === 0) {
          try {
            const resFallback = await fetch(`${apiBase}/category/with-products`);
            if (resFallback.ok) {
              const json = await resFallback.json();
              if (Array.isArray(json.data) && json.data.length > 0) {
                list = json.data;
              }
            }
          } catch {}
        }

        if (list.length > 0) {
          const dynamicList = list
            .filter((c: any) => c.slug || c.name)
            .map((c: any) => {
              const cleanSlug = (c.slug || c.name.toLowerCase().replace(/\s+/g, "-")).replace(/^\//, "");
              return {
                slug: `/category/${cleanSlug}`,
                name: `${c.name || "Category"} (/category/${cleanSlug})`,
              };
            })
            .sort((a, b) => a.name.localeCompare(b.name));

          setRouteOptions([
            { slug: "/category", name: "Shop by Category (Main Directory – /category)" },
            ...dynamicList,
          ]);
        }
      } catch {}
    };
    fetchCategoryList();
  }, []);

  const handleOpenAddModal = () => {
    setEditingContent(null);
    setShowAddModal(true);
  };

  const handleEditContent = (content: PageContentFormData) => {
    setEditingContent(content);
    setShowAddModal(true);
  };

  const handleDuplicateContent = (content: PageContentFormData) => {
    const cloned: PageContentFormData = {
      ...content,
      id: undefined,
      _id: undefined,
      route: `${content.route}-copy`,
      slug: `${content.slug || content.route}-copy`,
      metaTitle: `${content.metaTitle} (Copy)`,
      status: "Draft",
      createdAt: undefined,
      updatedAt: undefined,
    };
    setEditingContent(cloned);
    setShowAddModal(true);
    toast.success("Content cloned! Please choose a target route and review.");
  };

  const handleSaveModalContent = async (formData: PageContentFormData) => {
    const exists = pageContents.some(
      (item) => item.id === formData.id || (item._id && item._id === formData._id) || item.route === formData.route
    );
    const now = new Date().toISOString();
    let updatedList: PageContentFormData[];

    if (exists) {
      updatedList = pageContents.map((item) =>
        (formData.id && item.id === formData.id) ||
        (formData._id && item._id === formData._id) ||
        item.route === formData.route
          ? {
              ...item,
              ...formData,
              createdAt: item.createdAt || formData.createdAt || now,
              updatedAt: now,
            }
          : item
      );
      toast.success(`Updated content for route: ${formData.route}`);
    } else {
      updatedList = [
        {
          ...formData,
          createdAt: formData.createdAt || now,
          updatedAt: now,
        },
        ...pageContents,
      ];
      toast.success(`Created page content for route: ${formData.route}`);
    }

    setPageContents(updatedList);
    saveAllPageContents(updatedList);

    try {
      const res = await marketingApi.post("/page-content", formData);
      const json = res.data;
      if (json?.success) {
        toast.success("Saved to database successfully");
        if (json.data) {
          setPageContents((prev) =>
            prev.map((item) =>
              item.route === json.data.route ? { ...item, ...json.data } : item
            )
          );
        }
      } else {
        toast.error(json?.message || "Failed to save to database");
      }
    } catch (e: any) {
      console.warn("marketingApi save failed, attempting authenticated fallback:", e);
      try {
        const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
        const token = getAccessToken();
        let csrf = "";
        try { csrf = getClientCsrfToken(); } catch {}
        if (!csrf && typeof document !== "undefined") {
          const match = document.cookie.match(/(?:^|;\s*)(?:ig_csrf|csrf_token)=([^;]+)/);
          if (match) csrf = decodeURIComponent(match[1]);
        }
        const fallbackRes = await fetch(`${apiBase}/marketing/page-content`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(csrf ? { "X-CSRF-Token": decodeURIComponent(csrf) } : {}),
          },
          credentials: "include",
          body: JSON.stringify(formData),
        });
        const json = await fallbackRes.json();
        if (json?.success) {
          toast.success("Saved to database successfully");
          if (json.data) {
            setPageContents((prev) =>
              prev.map((item) =>
                item.route === json.data.route ? { ...item, ...json.data } : item
              )
            );
          }
        } else {
          toast.error(json?.message || "Failed to save to database");
        }
      } catch (err: any) {
        console.error("Failed to save to backend API", err);
        const msg = e?.response?.data?.message || err?.message || "Failed to sync with backend API";
        toast.error(msg);
      }
    }

    const cleanSlug = formData.route.replace(/^\/category\/?/, "") || "main-directory";
    if (formData.route === "/category" || formData.route.startsWith("/category/")) {
      const existingData = loadPageContent(cleanSlug);
      const catData: PageContentData = {
        ...existingData,
        targetSlug: cleanSlug,
        targetName: formData.metaTitle || cleanSlug,
        heroTitle: formData.metaTitle.split("–")[0]?.trim() || formData.metaTitle,
        heroDescription: formData.topContent,
        overviewTitle: formData.bottomTitle || "Directory Overview & Procurement Summary",
        whatIsSectionText: formData.bottomContent,
        faqs: (formData.faqs || []).map((f) => ({
          id: f.id,
          question: f.question,
          directAnswer: f.answer,
          categoryTag: "General",
        })),
      };
      savePageContent(catData);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const { id, _id, route } = deleteTarget;
    const targetId = _id || id || "";

    const updated = pageContents.filter(
      (p) => p.route !== route && p.id !== id && (p as any)._id !== _id
    );
    setPageContents(updated);
    saveAllPageContents(updated);

    const cleanSlug = route.replace(/^\/category\/?/, "") || "main-directory";
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem(`optima_page_content_${cleanSlug}`);
      } catch {}
    }

    try {
      const targetParam = targetId && targetId.length === 24 ? targetId : encodeURIComponent(route);
      const res = await marketingApi.delete(`/page-content/${targetParam}?route=${encodeURIComponent(route)}`);
      if (res.data?.success) {
        toast.success(`Deleted page content for ${route}`);
      } else {
        toast.error(res.data?.message || `Failed to delete page content for ${route}`);
      }
    } catch (e: any) {
      console.warn("marketingApi delete failed, attempting authenticated fallback:", e);
      try {
        const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
        const token = getAccessToken();
        let csrf = "";
        try { csrf = getClientCsrfToken(); } catch {}
        if (!csrf && typeof document !== "undefined") {
          const match = document.cookie.match(/(?:^|;\s*)(?:ig_csrf|csrf_token)=([^;]+)/);
          if (match) csrf = decodeURIComponent(match[1]);
        }
        const targetParam = targetId && targetId.length === 24 ? targetId : encodeURIComponent(route);
        const fallbackRes = await fetch(`${apiBase}/marketing/page-content/${targetParam}?route=${encodeURIComponent(route)}`, {
          method: "DELETE",
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(csrf ? { "X-CSRF-Token": decodeURIComponent(csrf) } : {}),
          },
          credentials: "include",
        });
        const json = await fallbackRes.json();
        if (json?.success) {
          toast.success(`Deleted page content for ${route}`);
        } else {
          toast.error(json?.message || "Delete failed on API");
        }
      } catch (err: any) {
        console.error("Delete failed on API", err);
        const msg = e?.response?.data?.message || err?.message || "Delete failed on API";
        toast.error(msg);
      }
    }

    setDeleteTarget(null);
  };

  const handleCopyRoute = (route: string) => {
    navigator.clipboard.writeText(`https://www.optimaconnect.in${route}`);
    setCopiedRoute(route);
    toast.success(`Copied route URL: https://www.optimaconnect.in${route}`);
    setTimeout(() => setCopiedRoute(null), 2000);
  };

  const stripHtml = (html?: string) => {
    if (!html) return "—";
    return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() || "—";
  };

  const getWordCount = (htmlText?: string) => {
    if (!htmlText) return 0;
    const plain = htmlText.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (!plain) return 0;
    return plain.split(/\s+/).length;
  };

  const isContentIncomplete = (item: PageContentFormData): boolean => {
    const hasTitle = Boolean(item.metaTitle && item.metaTitle.trim().length > 0);
    const hasDesc = Boolean(item.metaDescription && item.metaDescription.trim().length > 0);
    const hasKeywords = Boolean(item.metaKeywords && item.metaKeywords.trim().length > 0);
    const cleanTop = stripHtml(item.topContent || "").trim();
    const hasTopContent = Boolean(cleanTop && cleanTop !== "—" && cleanTop.length > 0);
    const hasBottomTitle = Boolean(item.bottomTitle && item.bottomTitle.trim().length > 0);
    const cleanBottom = stripHtml(item.bottomContent || "").trim();
    const hasBottomContent = Boolean(cleanBottom && cleanBottom !== "—" && cleanBottom.length > 0);
    const hasFaqs = Boolean(item.faqs && item.faqs.length > 0);
    const hasStatus = Boolean(item.status && item.status.trim().length > 0);

    return !(
      hasTitle &&
      hasDesc &&
      hasKeywords &&
      hasTopContent &&
      hasBottomTitle &&
      hasBottomContent &&
      hasFaqs &&
      hasStatus
    );
  };

  const getSurfaceType = (route: string): "category" | "brand" | "stores" | "product" | "other" => {
    if (route.startsWith("/category")) return "category";
    if (route.startsWith("/brand")) return "brand";
    if (route.startsWith("/stores")) return "stores";
    if (route.startsWith("/product")) return "product";
    return "other";
  };

  const getSurfaceIcon = (route: string) => {
    const surface = getSurfaceType(route);
    switch (surface) {
      case "category":
        return <Folder size={14} className="text-orange-600" />;
      case "brand":
        return <Tag size={14} className="text-blue-600" />;
      case "stores":
        return <Store size={14} className="text-purple-600" />;
      case "product":
        return <Package size={14} className="text-emerald-600" />;
      default:
        return <Globe size={14} className="text-gray-500" />;
    }
  };

  // KPI Metrics Calculations
  const metrics = useMemo(() => {
    const total = pageContents.length;
    const published = pageContents.filter((p) => p.status === "Published" || (p.status as string) === "published").length;
    const draftOrReview = total - published;
    const totalFaqs = pageContents.reduce((acc, p) => acc + (p.faqs?.length || 0), 0);
    const avgFaqs = total > 0 ? (totalFaqs / total).toFixed(1) : "0";

    const completedSeo = pageContents.filter(
      (p) => p.metaTitle?.trim() && p.metaDescription?.trim()
    ).length;
    const seoCoveragePct = total > 0 ? Math.round((completedSeo / total) * 100) : 0;

    const categoriesCount = pageContents.filter((p) => p.route.startsWith("/category")).length;
    const brandsCount = pageContents.filter((p) => p.route.startsWith("/brand")).length;
    const storesCount = pageContents.filter((p) => p.route.startsWith("/stores")).length;
    const productsCount = pageContents.filter((p) => p.route.startsWith("/product")).length;

    return {
      total,
      published,
      draftOrReview,
      publishedPct: total > 0 ? Math.round((published / total) * 100) : 0,
      totalFaqs,
      avgFaqs,
      completedSeo,
      seoCoveragePct,
      categoriesCount,
      brandsCount,
      storesCount,
      productsCount,
    };
  }, [pageContents]);

  // Filtered and Sorted Content List
  const filteredContents = useMemo(() => {
    return pageContents
      .filter((item) => {
        // 1. Surface Filter
        if (surfaceFilter !== "all") {
          const itemSurface = getSurfaceType(item.route);
          if (itemSurface !== surfaceFilter) return false;
        }

        // 2. Status Filter
        if (statusFilter !== "all") {
          if (item.status?.toLowerCase() !== statusFilter.toLowerCase()) return false;
        }

        // 3. Search Query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const qNorm = q.replace(/[^a-z0-9]/g, "");

          const routeStr = item.route.toLowerCase();
          const routeNorm = routeStr.replace(/[^a-z0-9]/g, "");

          const titleStr = (item.metaTitle || "").toLowerCase();
          const titleNorm = titleStr.replace(/[^a-z0-9]/g, "");

          const descStr = (item.metaDescription || "").toLowerCase();
          const keywordsStr = (item.metaKeywords || "").toLowerCase();

          const matchRoute =
            routeStr.includes(q) || (qNorm.length > 1 && routeNorm.includes(qNorm));
          const matchTitle =
            titleStr.includes(q) || (qNorm.length > 1 && titleNorm.includes(qNorm));
          const matchDesc = descStr.includes(q);
          const matchKeywords = keywordsStr.includes(q);
          const matchFaq = (item.faqs || []).some(
            (f) =>
              f.question.toLowerCase().includes(q) ||
              f.answer.toLowerCase().includes(q) ||
              (qNorm.length > 1 &&
                (f.question.toLowerCase().replace(/[^a-z0-9]/g, "").includes(qNorm) ||
                  f.answer.toLowerCase().replace(/[^a-z0-9]/g, "").includes(qNorm)))
          );

          if (!matchRoute && !matchTitle && !matchDesc && !matchKeywords && !matchFaq) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        // Push incomplete data to the bottom of the table
        const incA = isContentIncomplete(a) ? 1 : 0;
        const incB = isContentIncomplete(b) ? 1 : 0;
        if (incA !== incB) {
          return incA - incB; // complete first (0), incomplete at bottom (1)
        }

        if (sortBy === "updated-desc") {
          const dateA = new Date(a.updatedAt || a.createdAt || 0).getTime();
          const dateB = new Date(b.updatedAt || b.createdAt || 0).getTime();
          return dateB - dateA;
        }
        if (sortBy === "created-desc") {
          const dateA = new Date(a.createdAt || 0).getTime();
          const dateB = new Date(b.createdAt || 0).getTime();
          return dateB - dateA;
        }
        if (sortBy === "route-asc") {
          return a.route.localeCompare(b.route);
        }
        if (sortBy === "route-desc") {
          return b.route.localeCompare(a.route);
        }
        if (sortBy === "title-asc") {
          return (a.metaTitle || "").localeCompare(b.metaTitle || "");
        }
        if (sortBy === "faqs-desc") {
          return (b.faqs?.length || 0) - (a.faqs?.length || 0);
        }
        return 0;
      });
  }, [pageContents, surfaceFilter, statusFilter, searchQuery, sortBy]);

  const hasActiveFilters = searchQuery.trim() !== "" || surfaceFilter !== "all" || statusFilter !== "all";

  const exportRowsPreview = filteredContents.filter(
    (item) => exportRouteTypes[getSurfaceType(item.route) as keyof typeof exportRouteTypes] ?? true
  );

  const clearAllFilters = () => {
    setSearchQuery("");
    setSurfaceFilter("all");
    setStatusFilter("all");
  };

  return (
    <div className="w-full min-h-screen bg-[#F8FAFC] p-4 sm:p-6 lg:p-8 space-y-6">
      {/* 1. Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Page Content</h1>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => setShowExportModal(true)}
            className="bg-white hover:bg-green-50 border border-green-300 text-green-700 px-4 py-2.5 rounded-lg flex items-center gap-2 transition-all duration-200 shadow-sm hover:shadow-md text-sm font-medium whitespace-nowrap cursor-pointer"
          >
            <Download size={16} />
            <span>Export</span>
          </button>
          <button
            onClick={handleOpenAddModal}
            className="bg-gradient-to-r from-[#F6550C] to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white px-4 py-2.5 rounded-lg flex items-center gap-2 transition-all duration-200 shadow-md hover:shadow-lg text-sm font-medium whitespace-nowrap cursor-pointer"
          >
            <Plus size={16} />
            <span>+ Add Page Content</span>
          </button>
        </div>
      </div>


      {/* 3. Search, Filter & Content Operations Bar */}
      <div className="bg-white rounded-2xl border border-gray-200/80 p-4 sm:p-5 shadow-xs space-y-4">
        {/* Surface Route Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setSurfaceFilter("all")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                surfaceFilter === "all"
                  ? "bg-[#0A3D62] text-white shadow-xs"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              <span>All Routes</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  surfaceFilter === "all" ? "bg-[#082D49] text-white" : "bg-gray-200 text-gray-700"
                }`}
              >
                {metrics.total}
              </span>
            </button>

            <button
              onClick={() => setSurfaceFilter("category")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                surfaceFilter === "category"
                  ? "bg-orange-600 text-white shadow-xs"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              <Folder size={13} />
              <span>Categories</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  surfaceFilter === "category" ? "bg-orange-700 text-white" : "bg-gray-200 text-gray-700"
                }`}
              >
                {metrics.categoriesCount}
              </span>
            </button>

            <button
              onClick={() => setSurfaceFilter("brand")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                surfaceFilter === "brand"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              <Tag size={13} />
              <span>Brands</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  surfaceFilter === "brand" ? "bg-blue-700 text-white" : "bg-gray-200 text-gray-700"
                }`}
              >
                {metrics.brandsCount}
              </span>
            </button>

            <button
              onClick={() => setSurfaceFilter("stores")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                surfaceFilter === "stores"
                  ? "bg-purple-600 text-white shadow-xs"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              <Store size={13} />
              <span>Stores</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  surfaceFilter === "stores" ? "bg-purple-700 text-white" : "bg-gray-200 text-gray-700"
                }`}
              >
                {metrics.storesCount}
              </span>
            </button>

            <button
              onClick={() => setSurfaceFilter("product")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                surfaceFilter === "product"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              <Package size={13} />
              <span>Products</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  surfaceFilter === "product" ? "bg-emerald-700 text-white" : "bg-gray-200 text-gray-700"
                }`}
              >
                {metrics.productsCount}
              </span>
            </button>
          </div>
        </div>

        {/* Search, Status & Sorting Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-lg">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search route (e.g. /category/power-tools), title, keyword, or FAQs..."
              className="w-full bg-gray-50 hover:bg-white focus:bg-white border border-gray-200 rounded-xl pl-10 pr-9 py-2 text-xs sm:text-sm text-gray-900 outline-none focus:ring-2 focus:ring-[#F6550C]/20 focus:border-[#F6550C] transition shadow-2xs placeholder:text-gray-400"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5"
                title="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Filters & Sorting */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Status Dropdown */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-gray-500 font-medium hidden sm:inline">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs font-semibold bg-gray-50 hover:bg-white border border-gray-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-[#F6550C]/20 focus:border-[#F6550C] text-gray-700 cursor-pointer shadow-2xs"
              >
                <option value="all">All Statuses</option>
                <option value="Published">Published (Live)</option>
                <option value="Review">In Review</option>
                <option value="Draft">Draft</option>
                <option value="Archived">Archived</option>
              </select>
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-gray-500 font-medium hidden sm:inline">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as TSortOption)}
                className="text-xs font-semibold bg-gray-50 hover:bg-white border border-gray-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-[#F6550C]/20 focus:border-[#F6550C] text-gray-700 cursor-pointer shadow-2xs"
              >
                <option value="updated-desc">Recently Updated</option>
                <option value="created-desc">Date Created</option>
                <option value="route-asc">Route Path (A-Z)</option>
                <option value="route-desc">Route Path (Z-A)</option>
                <option value="title-asc">Meta Title (A-Z)</option>
                <option value="faqs-desc">Most FAQs</option>
              </select>
            </div>

            {hasActiveFilters && (
              <button
                onClick={clearAllFilters}
                className="px-3 py-2 text-xs font-bold text-[#F6550C] hover:bg-orange-50 rounded-xl transition inline-flex items-center gap-1"
              >
                <X size={13} /> Reset
              </button>
            )}
          </div>
        </div>

        {/* Results Counter Bar */}
        <div className="flex items-center justify-between text-xs text-gray-500 pt-1">
          <div className="flex items-center flex-wrap gap-2">
            <span>
              Showing <strong className="text-gray-900">{filteredContents.length}</strong> of{" "}
              <strong className="text-gray-900">{pageContents.length}</strong> configured routes
            </span>
            {hasActiveFilters && <span className="text-[#F6550C] font-semibold">(filtered)</span>}
            {(() => {
              const incCount = filteredContents.filter(isContentIncomplete).length;
              return incCount > 0 ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded-md">
                  <AlertTriangle size={12} className="text-red-500" />
                  {incCount} incomplete (shown at bottom)
                </span>
              ) : null;
            })()}
          </div>
        </div>
      </div>

      {/* 4. Main Content: Table View OR Cards View */}
      {filteredContents.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200/80 p-12 text-center shadow-xs space-y-4">
          <div className="w-16 h-16 rounded-full bg-orange-50 text-[#F6550C] border border-orange-100 flex items-center justify-center mx-auto">
            <Search size={28} />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900">No matching page contents found</h3>
            <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
              {hasActiveFilters
                ? "Try adjusting your search query, route type pill, or publication status filter."
                : "You haven't configured any route SEO or page content yet."}
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
            {hasActiveFilters ? (
              <button
                onClick={clearAllFilters}
                className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 transition"
              >
                Clear Filters
              </button>
            ) : null}
            <button
              onClick={handleOpenAddModal}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#F6550C] to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white text-xs font-bold inline-flex items-center gap-2 shadow-sm shadow-orange-500/20 transition"
            >
              <Plus size={14} /> + Add Page Content
            </button>
          </div>
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/95 text-gray-600 uppercase text-[10px] font-bold tracking-wider sticky top-0 z-10">
                  <th className="px-3 py-2.5 whitespace-nowrap min-w-[280px]">Route</th>
                  <th className="px-3 py-2.5 whitespace-nowrap min-w-[280px] max-w-[340px]">Meta Title</th>
                  <th className="px-3 py-2.5 whitespace-nowrap min-w-[320px] max-w-[400px]">Meta Description</th>
                  <th className="px-3 py-2.5 whitespace-nowrap min-w-[240px] max-w-[320px]">Meta Keywords</th>
                  <th className="px-3 py-2.5 whitespace-nowrap min-w-[360px] max-w-[460px]">Top Content</th>
                  <th className="px-3 py-2.5 whitespace-nowrap min-w-[220px] max-w-[280px]">Bottom Title</th>
                  <th className="px-3 py-2.5 whitespace-nowrap min-w-[360px] max-w-[460px]">Bottom Content</th>
                  <th className="px-3 py-2.5 whitespace-nowrap min-w-[110px]">FAQs</th>
                  <th className="px-3 py-2.5 whitespace-nowrap min-w-[110px]">Status</th>
                  <th className="px-3 py-2.5 whitespace-nowrap min-w-[170px]">Date</th>
                  <th className="px-3 py-2.5 whitespace-nowrap min-w-[120px] text-right sticky right-0 bg-gray-50/95 shadow-[-6px_0_10px_-4px_rgba(0,0,0,0.06)]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredContents.map((item) => {
                  const statusInfo =
                    STATUS_CONFIG[item.status] || STATUS_CONFIG.Draft;
                  const topWords = getWordCount(item.topContent);
                  const bottomWords = getWordCount(item.bottomContent);
                  const cleanTopText = stripHtml(item.topContent);
                  const cleanBottomText = stripHtml(item.bottomContent);
                  const keywordList = (item.metaKeywords || "")
                    .split(",")
                    .map((k) => k.trim())
                    .filter(Boolean);

                  const isIncomplete = isContentIncomplete(item);

                  return (
                    <tr
                      key={item.id || item._id || item.route}
                      className={`transition duration-150 group ${
                        isIncomplete
                          ? "bg-red-50/60 hover:bg-red-100/50 border-l-4 border-l-red-500"
                          : "hover:bg-orange-50/25"
                      }`}
                    >
                      {/* 1. Route */}
                      <td className="px-3 py-2 align-top min-w-[280px]">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <div className="p-1 rounded bg-gray-100 shrink-0">
                            {getSurfaceIcon(item.route)}
                          </div>
                          <span className="font-mono text-xs font-bold text-gray-900 bg-gray-100/90 px-1.5 py-0.5 rounded border border-gray-200/90 group-hover:border-gray-300">
                            {item.route}
                          </span>
                          {isIncomplete && (
                            <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-red-100 text-red-700 border border-red-200 shrink-0">
                              Incomplete
                            </span>
                          )}
                          <button
                            onClick={() => handleCopyRoute(item.route)}
                            className="text-gray-400 hover:text-gray-700 p-0.5 rounded transition shrink-0"
                            title="Copy route URL"
                          >
                            {copiedRoute === item.route ? (
                              <Check size={11} className="text-emerald-600" />
                            ) : (
                              <Copy size={11} />
                            )}
                          </button>
                          <Link
                            href={item.route}
                            target="_blank"
                            className="text-gray-400 hover:text-[#F6550C] p-0.5 rounded transition shrink-0"
                            title="Open live public URL"
                          >
                            <ExternalLink size={11} />
                          </Link>
                        </div>
                      </td>

                      {/* 2. Meta Title */}
                      <td className="px-3 py-2 align-top min-w-[280px] max-w-[340px]">
                        {item.metaTitle && item.metaTitle.trim().length > 0 ? (
                          <div>
                            <p
                              className="font-semibold text-gray-900 text-xs line-clamp-1 leading-snug group-hover:text-[#F6550C] transition"
                              title={item.metaTitle}
                            >
                              {item.metaTitle}
                            </p>
                            <span className="text-[10px] text-gray-400 font-mono block">
                              {item.metaTitle.length}/60 chars
                            </span>
                          </div>
                        ) : (
                          <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-red-100/90 text-red-700 border border-red-200">
                            Missing Title
                          </span>
                        )}
                      </td>

                      {/* 3. Meta Description */}
                      <td className="px-3 py-2 align-top min-w-[320px] max-w-[400px]">
                        {item.metaDescription && item.metaDescription.trim().length > 0 ? (
                          <div>
                            <p
                              className="text-xs text-gray-600 line-clamp-2 leading-snug"
                              title={item.metaDescription}
                            >
                              {item.metaDescription}
                            </p>
                            <span className="text-[10px] text-gray-400 font-mono block">
                              {item.metaDescription.length}/160 chars
                            </span>
                          </div>
                        ) : (
                          <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-red-100/90 text-red-700 border border-red-200">
                            Missing Desc
                          </span>
                        )}
                      </td>

                      {/* 4. Meta Keywords */}
                      <td className="px-3 py-2 align-top min-w-[240px] max-w-[320px]">
                        {keywordList.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {keywordList.slice(0, 4).map((kw, i) => (
                              <span
                                key={i}
                                className="inline-block px-1.5 py-0.2 bg-gray-100 text-gray-700 rounded text-[10px] font-medium border border-gray-200/90 truncate max-w-[140px]"
                                title={kw}
                              >
                                {kw}
                              </span>
                            ))}
                            {keywordList.length > 4 && (
                              <span
                                className="inline-block px-1 py-0.2 bg-gray-50 text-gray-500 rounded text-[10px] font-medium border border-gray-200"
                                title={keywordList.slice(4).join(", ")}
                              >
                                +{keywordList.length - 4}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-red-100/90 text-red-700 border border-red-200">
                            No Keywords
                          </span>
                        )}
                      </td>

                      {/* 5. Top Content */}
                      <td className="px-3 py-2 align-top min-w-[360px] max-w-[460px]">
                        {cleanTopText && cleanTopText !== "—" ? (
                          <div className="space-y-0.5">
                            <p
                              className="text-xs text-gray-700 line-clamp-2 leading-snug"
                              title={cleanTopText}
                            >
                              {cleanTopText}
                            </p>
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-orange-700 bg-orange-50 border border-orange-200 px-1.5 py-0.2 rounded">
                              {topWords} words
                            </span>
                          </div>
                        ) : (
                          <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-red-100/90 text-red-700 border border-red-200">
                            Empty Content
                          </span>
                        )}
                      </td>

                      {/* 6. Bottom Title */}
                      <td className="px-3 py-2 align-top min-w-[220px] max-w-[280px]">
                        {item.bottomTitle && item.bottomTitle.trim().length > 0 ? (
                          <p
                            className="font-semibold text-gray-800 text-xs line-clamp-1 leading-snug"
                            title={item.bottomTitle}
                          >
                            {item.bottomTitle}
                          </p>
                        ) : (
                          <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-red-100/90 text-red-700 border border-red-200">
                            Missing Title
                          </span>
                        )}
                      </td>

                      {/* 7. Bottom Content */}
                      <td className="px-3 py-2 align-top min-w-[360px] max-w-[460px]">
                        {cleanBottomText && cleanBottomText !== "—" ? (
                          <div className="space-y-0.5">
                            <p
                              className="text-xs text-gray-700 line-clamp-2 leading-snug"
                              title={cleanBottomText}
                            >
                              {cleanBottomText}
                            </p>
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.2 rounded">
                              {bottomWords} words
                            </span>
                          </div>
                        ) : (
                          <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-red-100/90 text-red-700 border border-red-200">
                            Empty Content
                          </span>
                        )}
                      </td>

                      {/* 8. FAQs (Count) */}
                      <td className="px-3 py-2 align-top whitespace-nowrap min-w-[110px]">
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 shadow-2xs ${
                            (item.faqs?.length || 0) > 0
                              ? "bg-green-50 text-green-700 border border-green-200"
                              : "bg-red-100/90 text-red-700 border border-red-200"
                          }`}
                        >
                          <HelpCircle size={12} />
                          <span>FAQs ({item.faqs?.length || 0})</span>
                        </span>
                      </td>

                      {/* 9. Status */}
                      <td className="px-3 py-2 align-top whitespace-nowrap min-w-[110px]">
                        {item.status && item.status.trim().length > 0 ? (
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${statusInfo.bg} ${statusInfo.text} ${statusInfo.border}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`} />
                            {item.status}
                          </span>
                        ) : (
                          <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-100/90 text-red-700 border border-red-200">
                            No Status
                          </span>
                        )}
                      </td>

                      {/* 10. Date (Created & Updated) */}
                      <td className="px-3 py-2 align-top whitespace-nowrap min-w-[170px]">
                        <div className="space-y-1 text-[11px] leading-tight">
                          <div className="flex items-center gap-1.5" title={`Updated: ${formatDateTimeDisplay(item.updatedAt || item.createdAt)}`}>
                            <span className="text-[9px] font-bold uppercase tracking-wider px-1 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0 font-mono">
                              UPD
                            </span>
                            <span className="font-semibold text-gray-800">
                              {formatDateTimeDisplay(item.updatedAt || item.createdAt)}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 text-gray-500" title={`Created: ${formatDateTimeDisplay(item.createdAt)}`}>
                            <span className="text-[9px] font-bold uppercase tracking-wider px-1 py-0.2 rounded bg-gray-100 text-gray-600 border border-gray-200 shrink-0 font-mono">
                              CRE
                            </span>
                            <span className="text-gray-500">
                              {formatDateTimeDisplay(item.createdAt)}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* 11. Actions (Sticky on right) */}
                      <td
                        className={`px-3 py-2 align-top text-right whitespace-nowrap min-w-[120px] sticky right-0 transition shadow-[-6px_0_10px_-4px_rgba(0,0,0,0.06)] ${
                          isIncomplete
                            ? "bg-[#FFF5F5] group-hover:bg-[#FEE2E2]"
                            : "bg-white group-hover:bg-[#FFF9F5]"
                        }`}
                      >
                        <div className="flex items-center justify-end gap-1">
                          {/* Edit Button */}
                          <button
                            onClick={() => handleEditContent(item)}
                            className="p-1 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition"
                            title="Edit Content & SEO"
                          >
                            <Edit3 size={15} />
                          </button>

                          {/* Clone / Duplicate Button */}
                          <button
                            onClick={() => handleDuplicateContent(item)}
                            className="p-1 text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 rounded transition"
                            title="Duplicate to new route"
                          >
                            <Copy size={15} />
                          </button>

                          {/* Delete Button */}
                          <button
                            onClick={() => setDeleteTarget(item)}
                            className="p-1 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition"
                            title="Delete Content"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. Edit / Add Content Full Modal */}
      <AddPageContentModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSave={handleSaveModalContent}
        initialData={editingContent}
        availableRoutes={routeOptions}
      />

      {/* Export Column Selector Modal */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 border border-gray-200 space-y-5 animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-green-50 text-green-700 rounded-xl">
                <Download size={22} />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900">Export to Excel</h3>
                <p className="text-xs text-gray-500">
                  {exportRowsPreview.length} row{exportRowsPreview.length !== 1 ? "s" : ""} will be exported
                </p>
              </div>
            </div>

            {/* Route Type Filter */}
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-gray-700 pb-1 border-b border-gray-100">Route Types</p>

              {/* All Routes master row */}
              <label className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 cursor-pointer transition group">
                <input
                  type="checkbox"
                  checked={Object.values(exportRouteTypes).every(Boolean)}
                  ref={(el) => {
                    if (el) el.indeterminate =
                      Object.values(exportRouteTypes).some(Boolean) &&
                      !Object.values(exportRouteTypes).every(Boolean);
                  }}
                  onChange={(e) =>
                    setExportRouteTypes({ category: e.target.checked, brand: e.target.checked, stores: e.target.checked, product: e.target.checked, other: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#0A3D62] cursor-pointer"
                />
                <span className="text-xs font-semibold text-gray-800 group-hover:text-gray-900 flex-1">All Routes</span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded border bg-[#0A3D62]/10 text-[#0A3D62] border-[#0A3D62]/20">
                  {metrics.total}
                </span>
              </label>

              <div className="pl-5 space-y-1">
                {([
                  { key: "category", label: "Categories", icon: <Folder size={12} className="text-orange-500" />, count: metrics.categoriesCount, accent: "text-orange-700 bg-orange-50 border-orange-200" },
                  { key: "brand",    label: "Brands",     icon: <Tag    size={12} className="text-blue-500"   />, count: metrics.brandsCount,     accent: "text-blue-700 bg-blue-50 border-blue-200"     },
                  { key: "stores",   label: "Stores",     icon: <Store  size={12} className="text-purple-500" />, count: metrics.storesCount,     accent: "text-purple-700 bg-purple-50 border-purple-200" },
                  { key: "product",  label: "Products",   icon: <Package size={12} className="text-emerald-500"/>, count: metrics.productsCount, accent: "text-emerald-700 bg-emerald-50 border-emerald-200" },
                ] as { key: keyof typeof exportRouteTypes; label: string; icon: React.ReactNode; count: number; accent: string }[]).map(({ key, label, icon, count, accent }) => (
                  <label key={key} className="flex items-center gap-3 p-1.5 rounded-lg hover:bg-gray-50 cursor-pointer transition group">
                    <input
                      type="checkbox"
                      checked={exportRouteTypes[key]}
                      onChange={(e) => setExportRouteTypes((prev) => ({ ...prev, [key]: e.target.checked }))}
                      className="w-4 h-4 accent-[#F6550C] cursor-pointer"
                    />
                    <span className="flex items-center gap-1.5 flex-1">
                      {icon}
                      <span className="text-xs font-medium text-gray-700 group-hover:text-gray-900">{label}</span>
                    </span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${accent}`}>{count}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Column Selector */}
            <div className="space-y-2">
              <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                <span className="text-xs font-bold text-gray-700">Columns</span>
                <div className="flex gap-3">
                  <button
                    onClick={() =>
                      setExportFields(Object.fromEntries(Object.keys(exportFields).map((k) => [k, true])))
                    }
                    className="text-xs text-[#F6550C] font-semibold hover:underline"
                  >
                    All
                  </button>
                  <button
                    onClick={() =>
                      setExportFields(Object.fromEntries(Object.keys(exportFields).map((k) => [k, false])))
                    }
                    className="text-xs text-gray-500 font-semibold hover:underline"
                  >
                    None
                  </button>
                </div>
              </div>

              {Object.keys(EXPORT_FIELD_LABELS).map((field) => (
                <label
                  key={field}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 cursor-pointer transition group"
                >
                  <input
                    type="checkbox"
                    checked={exportFields[field] ?? false}
                    onChange={(e) =>
                      setExportFields((prev) => ({ ...prev, [field]: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#F6550C] cursor-pointer"
                  />
                  <span className="text-xs font-medium text-gray-700 group-hover:text-gray-900">
                    {EXPORT_FIELD_LABELS[field]}
                  </span>
                </label>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setShowExportModal(false)}
                className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExport}
                className="px-5 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold shadow-xs transition inline-flex items-center gap-2"
              >
                <Download size={14} />
                Export Excel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. Delete Confirmation Dialog */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-gray-200 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-red-50 text-red-600 rounded-xl">
                <AlertTriangle size={24} />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900">Delete Page Content</h3>
                <p className="text-xs text-gray-500">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              Are you sure you want to delete the SEO metadata, top intro, bottom guide, and FAQs configured for:
            </p>

            <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 font-mono text-xs text-gray-900 font-bold break-all">
              {deleteTarget.route}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs transition"
              >
                Delete Forever
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export { ContentPage };

export default ContentPage;
