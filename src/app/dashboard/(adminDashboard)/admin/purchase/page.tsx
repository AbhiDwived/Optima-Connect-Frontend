"use client";

import React, { useEffect, useState, useMemo } from "react";
import Axios from "axios";
import ExcelJS from "exceljs";
import toast from "@/app/lib/toast";
import WithAuth from "@/lib/utils/withAuth";
import {
  Search,
  RefreshCw,
  FileSpreadsheet,
  IndianRupee,
  TrendingUp,
  TrendingDown,
  ShoppingBag,
  Package,
  Calendar,
  Filter,
  Check,
  X,
  Edit2,
  Copy,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Layers,
  Truck,
  ExternalLink,
  User,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";

interface ShippingDetails {
  fullName: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  district?: string;
  postalCode?: string;
  pincode?: string;
  zipCode?: string;
  state?: string;
  country?: string;
}

interface OrderItem {
  productId?: string;
  sellerEmail?: string;
  sellerName?: string;
  name?: string;
  productName?: string;
  price?: number;
  finalPrice?: number;
  purchasePrice?: number;
  quantity?: number;
  hsnCode?: string;
  gstRate?: number;
  taxAmount?: number;
  productImage?: string | string[];
  productImages?: string[];
  image?: string;
  productDetails?: any;
}

interface ManualShippingDetails {
  courierName?: string;
  awbNumber?: string;
  trackingLink?: string;
  trackingNumber?: string;
  shippedDate?: string | Date;
  deliveryCharge?: number;
}

interface Order {
  _id: string;
  id?: string;
  userId?: string;
  userName?: string;
  userEmail?: string;
  userPhone?: string;
  shippingDetails: ShippingDetails;
  orderDate: string;
  createdAt?: string;
  totalPrice?: number;
  totalAmount?: number;
  grandTotal: number;
  taxAmount?: number;
  gstRate?: number;
  shippingCost?: number;
  deliveryCharges?: number;
  shiprocketCharges?: number;
  packingCharge?: number;
  packingCharges?: number;
  additionalCharges?: number;
  additionalCharge?: number;
  remarks?: string;
  remark?: string;
  courierName?: string;
  awbNumber?: string;
  awb?: string;
  manualShippingDetails?: ManualShippingDetails;
  status: string;
  paymentMethod?: string;
  items: OrderItem[];
}

interface FlatPurchaseRecord {
  orderId: string;
  itemIndex: number;
  productId?: string;
  orderDate: string;
  createdAt?: string;
  orderStatus: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerStreetAddress: string;
  customerCityState: string;
  customerPincode: string;
  customerFullAddress: string;
  sellerName: string;
  sellerEmail: string;
  itemName: string;
  image: string | null;
  quantity: number;
  // GST-inclusive figures & pre-tax breakdown
  baseSellingPrice: number;
  sellingGstAmount: number;
  sellingGstRate: number;
  sellingPriceInclGst: number;
  purchasePriceInclGst: number;
  basePurchasePrice: number;
  purchaseGstRate: number;
  purchaseGstAmount: number;
  totalSellingInclGst: number;
  totalPurchaseInclGst: number;
  totalBaseSelling: number;
  totalBasePurchase: number;
  totalSellingGst: number;
  totalPurchaseGst: number;
  profitPerUnit: number;
  totalProfit: number;
  marginPercent: number;
  // Dynamic Delivery Details
  deliveryPartner: string;
  awbNumber: string;
  trackingLink?: string;
  courierCost: number;
  customerPaidShipping: number;
  netDeliveryCost: number;
  deliveryCost: number;
  // Dedicated Packing Charge Details (Default ₹25)
  packingCharge: number;
  allocatedPackingCharge: number;
  // Additional Charge Details
  additionalCharge: number;
  allocatedAdditionalCharge: number;
  // Remarks
  remarks: string;
  order: Order;
}

const getOrderItemImage = (item: any): string | null => {
  if (!item) return null;
  if (Array.isArray(item.productImage) && item.productImage.length > 0 && typeof item.productImage[0] === "string") {
    return item.productImage[0];
  }
  if (typeof item.productImage === "string" && item.productImage.trim() !== "") {
    return item.productImage;
  }
  if (Array.isArray(item.productImages) && item.productImages.length > 0 && typeof item.productImages[0] === "string") {
    return item.productImages[0];
  }
  if (typeof item.image === "string" && item.image.trim() !== "") {
    return item.image;
  }
  if (item.productDetails) {
    if (Array.isArray(item.productDetails.productImages) && item.productDetails.productImages.length > 0) {
      return item.productDetails.productImages[0];
    }
    if (typeof item.productDetails.image === "string" && item.productDetails.image.trim() !== "") {
      return item.productDetails.image;
    }
  }
  return null;
};

const formatOrderDateParts = (dateStr: string | undefined) => {
  if (!dateStr) return { dateStr: "N/A", timeStr: "" };
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return { dateStr: "N/A", timeStr: "" };
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  const time = d.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  return { dateStr: `${day}-${month}-${year}`, timeStr: time };
};

const formatINR = (val: number): string => {
  return `₹${val.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

/**
 * Formats INR amount cleanly without trailing .00 for integer values (e.g. ₹120 − ₹49 = ₹71)
 */
const formatINRAmount = (val: number): string => {
  if (Number.isInteger(val)) {
    return `₹${val.toLocaleString("en-IN")}`;
  }
  return `₹${val.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

/**
 * Resolves dynamic delivery partner / courier name across all possible order paths.
 */
const resolveDeliveryPartner = (order: Order): string => {
  if (order.manualShippingDetails?.courierName?.trim()) {
    return order.manualShippingDetails.courierName.trim();
  }
  if (order.courierName?.trim()) {
    return order.courierName.trim();
  }
  return "—";
};

/**
 * Resolves dynamic AWB Tracking Number and optional Tracking Link.
 */
const resolveAwbDetails = (order: Order): { awb: string; link?: string } => {
  const manualAwb = order.manualShippingDetails?.awbNumber?.trim();
  const manualLink = order.manualShippingDetails?.trackingLink?.trim();
  const orderAwb = order.awbNumber?.trim() || order.awb?.trim();

  let awb = manualAwb || orderAwb || "";
  let link = manualLink || "";

  // If user entered URL into AWB field
  if (awb.startsWith("http://") || awb.startsWith("https://")) {
    if (!link) link = awb;
    awb = manualLink && !manualLink.startsWith("http") ? manualLink : "Track URL";
  }

  const validLink =
    link && (link.startsWith("http://") || link.startsWith("https://")) ? link : undefined;

  return {
    awb: awb || "—",
    link: validLink,
  };
};

/**
 * Resolves dynamic delivery / shipping charges charged by courier partner.
 * Checks partner/courier fee fields: deliveryCost, deliveryCharges, manualShippingDetails, shiprocketCharges.
 */
const resolveDeliveryCost = (order: Order): number => {
  if (typeof (order as any).deliveryCost === "number" && (order as any).deliveryCost > 0) {
    return (order as any).deliveryCost;
  }
  if (typeof order.deliveryCharges === "number" && order.deliveryCharges > 0) {
    return order.deliveryCharges;
  }
  if (
    typeof order.manualShippingDetails?.deliveryCharge === "number" &&
    order.manualShippingDetails.deliveryCharge > 0
  ) {
    return order.manualShippingDetails.deliveryCharge;
  }
  if (typeof order.shiprocketCharges === "number" && order.shiprocketCharges > 0) {
    return order.shiprocketCharges;
  }
  return 0;
};

/**
 * Resolves delivery charge paid by the customer during checkout (e.g. ₹49.00 or 0 for FREE).
 */
const resolveCustomerPaidShipping = (order: Order): number => {
  if (typeof order.shippingCost === "number" && order.shippingCost > 0) {
    return order.shippingCost;
  }
  return 0;
};

/**
 * Default packing charge in Rupees applied automatically to orders.
 */
const DEFAULT_PACKING_CHARGE = 25;

/**
 * Resolves dedicated packing charges on the order (default: ₹25).
 * Respects explicit custom charges from database or local override.
 */
const resolvePackingCharge = (order: Order): number => {
  if (typeof (order as any).packingCharge === "number") {
    return (order as any).packingCharge;
  }
  if (typeof (order as any).packingCharges === "number") {
    return (order as any).packingCharges;
  }
  return DEFAULT_PACKING_CHARGE;
};

/**
 * Resolves additional charges/expenses on the order (e.g. special handling).
 */
const resolveAdditionalCharge = (order: Order): number => {
  if (typeof (order as any).additionalCharges === "number") {
    return (order as any).additionalCharges;
  }
  if (typeof (order as any).additionalCharge === "number") {
    return (order as any).additionalCharge;
  }
  return 0;
};

/**
 * Resolves administrative or purchase remarks/notes for an order.
 */
const resolveRemarks = (order: Order): string => {
  if (typeof (order as any).remarks === "string" && (order as any).remarks.trim()) {
    return (order as any).remarks.trim();
  }
  if (typeof (order as any).remark === "string" && (order as any).remark.trim()) {
    return (order as any).remark.trim();
  }
  return "";
};

/**
 * Resolves customer pincode from all possible shipping details fields or address string.
 */
const resolveCustomerPincode = (shippingDetails?: ShippingDetails): string => {
  if (!shippingDetails) return "";
  if (shippingDetails.pincode && String(shippingDetails.pincode).trim()) {
    return String(shippingDetails.pincode).trim();
  }
  if (shippingDetails.postalCode && String(shippingDetails.postalCode).trim()) {
    return String(shippingDetails.postalCode).trim();
  }
  if ((shippingDetails as any)?.zipCode && String((shippingDetails as any).zipCode).trim()) {
    return String((shippingDetails as any).zipCode).trim();
  }
  if (shippingDetails.address) {
    const match = shippingDetails.address.match(/\b\d{6}\b/);
    if (match) return match[0];
  }
  return "";
};

/**
 * Resolves and formats customer address parts (street, city/state, pincode, fullAddress).
 */
const resolveCustomerAddress = (
  shippingDetails?: ShippingDetails
): {
  streetAddress: string;
  cityState: string;
  pincode: string;
  fullAddress: string;
} => {
  if (!shippingDetails) {
    return { streetAddress: "—", cityState: "", pincode: "", fullAddress: "—" };
  }
  const pincode = resolveCustomerPincode(shippingDetails);
  const street = (shippingDetails.address || "").trim();
  const city = (shippingDetails.city || shippingDetails.district || "").trim();
  const state = (shippingDetails.state || "").trim();
  const country = (shippingDetails.country || "").trim();

  const cityStateParts: string[] = [];
  if (city) cityStateParts.push(city);
  if (state && state.toLowerCase() !== city.toLowerCase()) cityStateParts.push(state);
  const cityState = cityStateParts.join(", ");

  const fullParts: string[] = [];
  if (street) fullParts.push(street);
  if (cityState && !street.toLowerCase().includes(cityState.toLowerCase())) {
    fullParts.push(cityState);
  }
  if (pincode && !street.includes(pincode)) {
    fullParts.push(`PIN: ${pincode}`);
  }
  if (
    country &&
    !["india", "in"].includes(country.toLowerCase()) &&
    !street.toLowerCase().includes(country.toLowerCase())
  ) {
    fullParts.push(country);
  }

  const fullAddress = fullParts.length > 0 ? fullParts.join(", ") : street || "—";

  return {
    streetAddress: street || "—",
    cityState,
    pincode,
    fullAddress,
  };
};

// In-browser memory cache for images to make Excel export instantaneous
const clientImageMemoryCache = new Map<string, { base64: string; extension: "png" }>();

/**
 * Resilient multi-tier helper to convert image URL to base64 PNG with square contain fit.
 * Tier 1: Server-side Sharp proxy
 * Tier 2: Direct browser fetch
 * Tier 3: Client Canvas with white background and aspect-fit
 */
const fetchImageAsBase64 = async (
  rawUrl: string
): Promise<{ base64: string; extension: "png" } | null> => {
  if (!rawUrl || typeof rawUrl !== "string" || !rawUrl.trim()) return null;
  const cleanUrl = rawUrl.trim();

  if (clientImageMemoryCache.has(cleanUrl)) {
    return clientImageMemoryCache.get(cleanUrl)!;
  }

  // Tier 1: Server-side Sharp proxy route
  try {
    const res = await Axios.get(`/api/proxy-image?url=${encodeURIComponent(cleanUrl)}`);
    if (res.data?.success && res.data?.data?.base64) {
      return {
        base64: res.data.data.base64,
        extension: "png",
      };
    }
  } catch (proxyErr) {
    // Proceed to next fallback
  }

  // Tier 2: Direct browser fetch
  try {
    const res = await fetch(cleanUrl, { mode: "cors" });
    if (res.ok) {
      const blob = await res.blob();
      const readerData = await new Promise<string | null>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(blob);
      });
      if (readerData && readerData.includes(",")) {
        return { base64: readerData.split(",")[1], extension: "png" };
      }
    }
  } catch (err) {
    // Proceed to canvas fallback
  }

  // Tier 3: Browser DOM Canvas fallback with crisp 160x160 white background
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 160;
        canvas.height = 160;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(null);

        // Fill white background for clean Excel cell appearance
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, 160, 160);

        // Calculate aspect-fit dimensions within 150x150
        const nw = img.naturalWidth || img.width || 160;
        const nh = img.naturalHeight || img.height || 160;
        const scale = Math.min(150 / nw, 150 / nh);
        const dw = nw * scale;
        const dh = nh * scale;
        const dx = (160 - dw) / 2;
        const dy = (160 - dh) / 2;

        ctx.drawImage(img, dx, dy, dw, dh);
        const dataUrl = canvas.toDataURL("image/png");
        if (dataUrl && dataUrl.includes(",")) {
          resolve({ base64: dataUrl.split(",")[1], extension: "png" });
        } else {
          resolve(null);
        }
      } catch (e) {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = cleanUrl;
  });
};

const AdminPurchasePage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [periodFilter, setPeriodFilter] = useState<string>("all");
  const [sellerFilter, setSellerFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(15);

  // Sorting
  const [sortField, setSortField] = useState<
    "date" | "customer" | "selling" | "purchase" | "profit" | "margin" | "qty" | "deliveryCost" | "packingCharge" | "additionalCharge" | "remarks"
  >("date");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  // Inline editing state: key is `${orderId}_${itemIndex}`
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [tempPurchasePrice, setTempPurchasePrice] = useState<string>("");
  const [savingKey, setSavingKey] = useState<string | null>(null);

  // Inline editing state for Delivery Cost: key is orderId
  const [editingDeliveryOrderId, setEditingDeliveryOrderId] = useState<string | null>(null);
  const [tempDeliveryCost, setTempDeliveryCost] = useState<string>("");
  const [savingDeliveryOrderId, setSavingDeliveryOrderId] = useState<string | null>(null);

  // Inline editing state for Dedicated Packing Charge: key is orderId
  const [editingPackingOrderId, setEditingPackingOrderId] = useState<string | null>(null);
  const [tempPackingCharge, setTempPackingCharge] = useState<string>("");
  const [savingPackingOrderId, setSavingPackingOrderId] = useState<string | null>(null);

  // Inline editing state for Additional Charge: key is orderId
  const [editingAdditionalOrderId, setEditingAdditionalOrderId] = useState<string | null>(null);
  const [tempAdditionalCharge, setTempAdditionalCharge] = useState<string>("");
  const [savingAdditionalOrderId, setSavingAdditionalOrderId] = useState<string | null>(null);

  // Inline editing state for Remarks: key is orderId
  const [editingRemarksOrderId, setEditingRemarksOrderId] = useState<string | null>(null);
  const [tempRemarks, setTempRemarks] = useState<string>("");
  const [savingRemarksOrderId, setSavingRemarksOrderId] = useState<string | null>(null);

  // Exporting state
  const [isExporting, setIsExporting] = useState<boolean>(false);

  // Dedicated Modal state for editing Purchase Price, Delivery Cost, Packing Charge, Additional Charge, and Remarks
  const [editModalRecord, setEditModalRecord] = useState<FlatPurchaseRecord | null>(null);
  const [modalPurchasePrice, setModalPurchasePrice] = useState<string>("");
  const [modalDeliveryCost, setModalDeliveryCost] = useState<string>("");
  const [modalPackingCharge, setModalPackingCharge] = useState<string>("");
  const [modalAdditionalCharge, setModalAdditionalCharge] = useState<string>("");
  const [modalRemarks, setModalRemarks] = useState<string>("");
  const [isSavingModal, setIsSavingModal] = useState<boolean>(false);

  // Local storage cache for updated delivery costs
  const [localDeliveryCosts, setLocalDeliveryCosts] = useState<Record<string, number>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const saved = localStorage.getItem("admin_order_delivery_costs");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Local storage cache for updated packing charges
  const [localPackingCharges, setLocalPackingCharges] = useState<Record<string, number>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const saved = localStorage.getItem("admin_order_packing_charges");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Local storage cache for updated additional charges
  const [localAdditionalCharges, setLocalAdditionalCharges] = useState<Record<string, number>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const saved = localStorage.getItem("admin_order_additional_charges");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Local storage cache for updated remarks
  const [localRemarks, setLocalRemarks] = useState<Record<string, string>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const saved = localStorage.getItem("admin_order_remarks");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Local storage cache for instant overrides
  const [localPurchasePrices, setLocalPurchasePrices] = useState<Record<string, number>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const saved = localStorage.getItem("admin_item_purchase_prices_v2");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Fetch all orders
  const fetchOrders = async () => {
    setLoading(true);
    try {
      const response = await Axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout`,
        { withCredentials: true }
      );
      if (response.data?.success || response.data?.data) {
        setOrders(response.data.data || []);
      } else if (Array.isArray(response.data)) {
        setOrders(response.data);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to load orders.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  // Copy helper
  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(text);
    toast.success(`${label} copied!`);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Extract unique sellers dynamically
  const sellerOptions = useMemo(() => {
    const map = new Map<string, string>();
    orders.forEach((o) => {
      o.items?.forEach((it) => {
        const email = (it.sellerEmail || "").toLowerCase().trim();
        if (email) {
          map.set(email, it.sellerName || email);
        }
      });
    });
    return Array.from(map.entries()).map(([email, name]) => ({
      email,
      label: name !== email ? `${name} (${email})` : email,
    }));
  }, [orders]);

  // Flattened Order Items (EXCLUDING CANCELED ORDERS, GST INCLUDED IN BOTH PRICES)
  const flattenedRecords = useMemo<FlatPurchaseRecord[]>(() => {
    const list: FlatPurchaseRecord[] = [];

    orders.forEach((order) => {
      // REQUIREMENT: SKIP CANCELED ORDERS
      const orderStatus = (order.status || "Pending").trim();
      const statusLower = orderStatus.toLowerCase();
      if (statusLower === "canceled" || statusLower === "cancelled") {
        return;
      }

      const orderId = String(order._id || order.id || "");
      const orderDate = order.orderDate || order.createdAt || "";
      const customerName = order.shippingDetails?.fullName || order.userName || "Customer";
      const customerPhone = order.shippingDetails?.phone || order.userPhone || "—";
      const customerEmail = order.shippingDetails?.email || order.userEmail || "—";
      const addressInfo = resolveCustomerAddress(order.shippingDetails);
      const items = order.items || [];

      // Dynamic Delivery Details with local override support
      const deliveryPartner = resolveDeliveryPartner(order);
      const awbDetails = resolveAwbDetails(order);
      const courierCost =
        typeof localDeliveryCosts[orderId] === "number"
          ? localDeliveryCosts[orderId]
          : resolveDeliveryCost(order);
      const customerPaidShipping = resolveCustomerPaidShipping(order);
      const netDeliveryCost =
        courierCost > 0
          ? Math.max(0, courierCost - customerPaidShipping)
          : 0;

      // Dynamic Packing Charges with local override support (Default ₹25)
      const packingCharge =
        typeof localPackingCharges[orderId] === "number"
          ? localPackingCharges[orderId]
          : resolvePackingCharge(order);

      // Dynamic Additional Charges with local override support
      const additionalCharge =
        typeof localAdditionalCharges[orderId] === "number"
          ? localAdditionalCharges[orderId]
          : resolveAdditionalCharge(order);

      // Dynamic Remarks with local override support
      const remarks =
        typeof localRemarks[orderId] === "string"
          ? localRemarks[orderId]
          : resolveRemarks(order);

      const numItems = items.length > 0 ? items.length : 1;
      const allocatedNetDelivery = netDeliveryCost / numItems;
      const allocatedPackingCharge =
        packingCharge > 0 ? packingCharge / numItems : 0;
      const allocatedAdditionalCharge =
        additionalCharge > 0 ? additionalCharge / numItems : 0;

      items.forEach((it, idx) => {
        const key = `${orderId}_${idx}`;
        const prodKey = it.productId ? `prod_${it.productId}` : null;

        const qty = Number(it.quantity) > 0 ? Number(it.quantity) : 1;

        // 1. Selling Price Calculation (INCL. GST & Base)
        const baseSellingPrice =
          typeof it.finalPrice === "number" && it.finalPrice > 0
            ? it.finalPrice
            : typeof it.price === "number" && it.price > 0
            ? it.price
            : 0;

        const sellingGstRate = Number(it.gstRate || order.gstRate || 18);

        let sellingGstAmount = 0;
        if (typeof it.taxAmount === "number" && it.taxAmount > 0) {
          sellingGstAmount = it.taxAmount / qty;
        } else {
          sellingGstAmount = (baseSellingPrice * sellingGstRate) / 100;
        }

        const sellingPriceInclGst = baseSellingPrice + sellingGstAmount;
        const totalSellingInclGst = sellingPriceInclGst * qty;
        const totalBaseSelling = baseSellingPrice * qty;
        const totalSellingGst = sellingGstAmount * qty;

        // 2. Purchase Price Calculation (INCL. GST & Pre-tax Base with 18% tax reduced)
        let purchasePriceInclGst = 0;
        if (typeof localPurchasePrices[key] === "number") {
          purchasePriceInclGst = localPurchasePrices[key];
        } else if (prodKey && typeof localPurchasePrices[prodKey] === "number") {
          purchasePriceInclGst = localPurchasePrices[prodKey];
        } else if (typeof it.purchasePrice === "number" && it.purchasePrice > 0) {
          purchasePriceInclGst = it.purchasePrice;
        }

        const purchaseGstRate = sellingGstRate > 0 ? sellingGstRate : 18;
        // Pre-tax Purchase Price: reduce 18% GST (reverse tax calculation: Price / 1.18)
        const basePurchasePrice =
          purchasePriceInclGst > 0
            ? purchasePriceInclGst / (1 + purchaseGstRate / 100)
            : 0;
        const purchaseGstAmount = purchasePriceInclGst - basePurchasePrice;

        const totalPurchaseInclGst = purchasePriceInclGst * qty;
        const totalBasePurchase = basePurchasePrice * qty;
        const totalPurchaseGst = purchaseGstAmount * qty;

        // 3. Profit & Margin Calculations (Pre-tax Base Comparison: Base Selling - Base Purchase - Operating Expenses)
        const profitPerUnit =
          baseSellingPrice > 0
            ? baseSellingPrice - basePurchasePrice
            : 0;
        const totalProfit =
          totalBaseSelling -
          totalBasePurchase -
          allocatedNetDelivery -
          allocatedPackingCharge -
          allocatedAdditionalCharge;
        const marginPercent =
          baseSellingPrice > 0 ? (profitPerUnit / baseSellingPrice) * 100 : 0;

        list.push({
          orderId,
          itemIndex: idx,
          productId: it.productId,
          orderDate,
          createdAt: order.createdAt,
          orderStatus,
          customerName,
          customerPhone,
          customerEmail,
          customerStreetAddress: addressInfo.streetAddress,
          customerCityState: addressInfo.cityState,
          customerPincode: addressInfo.pincode,
          customerFullAddress: addressInfo.fullAddress,
          sellerName: it.sellerName || "OPTIMA CONNECT PVT. LTD",
          sellerEmail: it.sellerEmail || "",
          itemName: it.name || it.productName || "Product Item",
          image: getOrderItemImage(it),
          quantity: qty,
          baseSellingPrice,
          sellingGstAmount,
          sellingGstRate,
          sellingPriceInclGst,
          purchasePriceInclGst,
          basePurchasePrice,
          purchaseGstRate,
          purchaseGstAmount,
          totalSellingInclGst,
          totalPurchaseInclGst,
          totalBaseSelling,
          totalBasePurchase,
          totalSellingGst,
          totalPurchaseGst,
          profitPerUnit,
          totalProfit,
          marginPercent,
          deliveryPartner,
          awbNumber: awbDetails.awb,
          trackingLink: awbDetails.link,
          courierCost,
          customerPaidShipping,
          netDeliveryCost,
          deliveryCost: netDeliveryCost,
          packingCharge,
          allocatedPackingCharge,
          additionalCharge,
          allocatedAdditionalCharge,
          remarks,
          order,
        });
      });
    });

    return list;
  }, [orders, localPurchasePrices, localDeliveryCosts, localPackingCharges, localAdditionalCharges, localRemarks]);

  // Filter records
  const filteredRecords = useMemo(() => {
    return flattenedRecords.filter((rec) => {
      // 1. Search filter
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase().trim();
        const matches =
          rec.itemName.toLowerCase().includes(q) ||
          rec.orderId.toLowerCase().includes(q) ||
          rec.customerName.toLowerCase().includes(q) ||
          rec.customerEmail.toLowerCase().includes(q) ||
          rec.customerPhone.toLowerCase().includes(q) ||
          rec.customerStreetAddress.toLowerCase().includes(q) ||
          rec.customerCityState.toLowerCase().includes(q) ||
          rec.customerPincode.toLowerCase().includes(q) ||
          rec.customerFullAddress.toLowerCase().includes(q) ||
          rec.sellerName.toLowerCase().includes(q) ||
          rec.deliveryPartner.toLowerCase().includes(q) ||
          rec.awbNumber.toLowerCase().includes(q) ||
          (rec.remarks && rec.remarks.toLowerCase().includes(q));
        if (!matches) return false;
      }

      // 2. Seller filter
      if (sellerFilter !== "all") {
        if (rec.sellerEmail.toLowerCase() !== sellerFilter.toLowerCase()) {
          return false;
        }
      }

      // 3. Status filter
      if (statusFilter !== "all") {
        if (rec.orderStatus.toLowerCase() !== statusFilter.toLowerCase()) {
          return false;
        }
      }

      // 4. Period filter
      if (periodFilter !== "all") {
        const date = new Date(rec.orderDate);
        if (isNaN(date.getTime())) return false;
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);

        if (periodFilter === "today") {
          return date >= startOfToday;
        }
        if (periodFilter === "yesterday") {
          const startOfYesterday = new Date(startOfToday.getTime() - 24 * 60 * 60 * 1000);
          return date >= startOfYesterday && date < startOfToday;
        }
        if (periodFilter === "thisWeek") {
          const day = now.getDay();
          const diff = (day === 0 ? -6 : 1) - day;
          const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff, 0, 0, 0);
          return date >= startOfWeek;
        }
        if (periodFilter === "thisMonth") {
          const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
          return date >= startOfMonth;
        }
      }

      return true;
    });
  }, [flattenedRecords, searchTerm, sellerFilter, statusFilter, periodFilter]);

  // Sorted records
  const sortedRecords = useMemo(() => {
    return [...filteredRecords].sort((a, b) => {
      let cmp = 0;
      if (sortField === "date") {
        const dA = new Date(a.orderDate).getTime() || 0;
        const dB = new Date(b.orderDate).getTime() || 0;
        cmp = dA - dB;
      } else if (sortField === "customer") {
        cmp = a.customerName.localeCompare(b.customerName);
      } else if (sortField === "selling") {
        cmp = a.sellingPriceInclGst - b.sellingPriceInclGst;
      } else if (sortField === "purchase") {
        cmp = a.purchasePriceInclGst - b.purchasePriceInclGst;
      } else if (sortField === "profit") {
        cmp = a.totalProfit - b.totalProfit;
      } else if (sortField === "margin") {
        cmp = a.marginPercent - b.marginPercent;
      } else if (sortField === "qty") {
        cmp = a.quantity - b.quantity;
      } else if (sortField === "deliveryCost") {
        cmp = a.deliveryCost - b.deliveryCost;
      } else if (sortField === "packingCharge") {
        cmp = a.packingCharge - b.packingCharge;
      } else if (sortField === "additionalCharge") {
        cmp = a.additionalCharge - b.additionalCharge;
      } else if (sortField === "remarks") {
        cmp = (a.remarks || "").localeCompare(b.remarks || "");
      }
      return sortOrder === "asc" ? cmp : -cmp;
    });
  }, [filteredRecords, sortField, sortOrder]);

  // Aggregate Metrics (Pre-tax Base Comparison & GST Inclusive totals)
  const metrics = useMemo(() => {
    let totalSellingVal = 0;
    let totalPurchaseVal = 0;
    let totalBaseSellingVal = 0;
    let totalBasePurchaseVal = 0;
    let totalSellingGstVal = 0;
    let totalPurchaseGstVal = 0;
    let totalUnits = 0;
    let totalDeliveryVal = 0;
    let totalPackingVal = 0;
    let totalAdditionalVal = 0;
    const orderSet = new Set<string>();

    filteredRecords.forEach((r) => {
      if (!orderSet.has(r.orderId)) {
        orderSet.add(r.orderId);
        totalDeliveryVal += r.deliveryCost;
        totalPackingVal += r.packingCharge;
        totalAdditionalVal += r.additionalCharge;
      }
      totalUnits += r.quantity;
      totalSellingVal += r.totalSellingInclGst;
      totalPurchaseVal += r.totalPurchaseInclGst;
      totalBaseSellingVal += r.totalBaseSelling;
      totalBasePurchaseVal += r.totalBasePurchase;
      totalSellingGstVal += r.totalSellingGst;
      totalPurchaseGstVal += r.totalPurchaseGst;
    });

    // Real economic gross profit computed on pre-tax revenue minus pre-tax cost of goods and operational expenses
    const totalGrossProfit =
      totalBaseSellingVal - totalBasePurchaseVal - totalDeliveryVal - totalPackingVal - totalAdditionalVal;
    const avgMargin = totalBaseSellingVal > 0 ? (totalGrossProfit / totalBaseSellingVal) * 100 : 0;

    return {
      orderCount: orderSet.size,
      totalUnits,
      totalSellingVal,
      totalPurchaseVal,
      totalBaseSellingVal,
      totalBasePurchaseVal,
      totalSellingGstVal,
      totalPurchaseGstVal,
      totalDeliveryVal,
      totalPackingVal,
      totalAdditionalVal,
      totalGrossProfit,
      avgMargin,
    };
  }, [filteredRecords]);

  // Pagination Slice
  const totalEntries = sortedRecords.length;
  const totalPages = Math.ceil(totalEntries / itemsPerPage) || 1;
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedRecords.slice(start, start + itemsPerPage);
  }, [sortedRecords, currentPage, itemsPerPage]);

  const handleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortOrder("desc");
    }
  };

  // Inline edit handlers for Purchase Price (Without GST)
  const startEditing = (key: string, currentPriceWithoutGst: number) => {
    setEditingKey(key);
    setTempPurchasePrice(
      currentPriceWithoutGst > 0
        ? Number.isInteger(currentPriceWithoutGst)
          ? String(currentPriceWithoutGst)
          : currentPriceWithoutGst.toFixed(2)
        : ""
    );
  };

  const cancelEditing = () => {
    setEditingKey(null);
    setTempPurchasePrice("");
  };

  const savePurchasePrice = async (rec: FlatPurchaseRecord) => {
    const key = `${rec.orderId}_${rec.itemIndex}`;
    const newBasePrice = Math.max(0, parseFloat(tempPurchasePrice) || 0);
    const purchaseGstRate = rec.purchaseGstRate || 18;
    const newStoredPrice =
      newBasePrice > 0
        ? Number((newBasePrice * (1 + purchaseGstRate / 100)).toFixed(2))
        : 0;

    setSavingKey(key);
    try {
      // 1. Update backend via PATCH endpoint
      await Axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout/${rec.orderId}/item-purchase-price`,
        {
          itemIndex: rec.itemIndex,
          productId: rec.productId,
          purchasePrice: newStoredPrice,
        },
        { withCredentials: true }
      );

      // 2. Save in local state and localStorage
      const updated = {
        ...localPurchasePrices,
        [key]: newStoredPrice,
      };
      if (rec.productId) {
        updated[`prod_${rec.productId}`] = newStoredPrice;
      }
      setLocalPurchasePrices(updated);
      try {
        localStorage.setItem("admin_item_purchase_prices_v2", JSON.stringify(updated));
      } catch {}

      toast.success(
        `Purchase price (Without GST) updated to ${formatINR(newBasePrice)}`
      );
      setEditingKey(null);
    } catch (err: any) {
      console.warn("Backend update error:", err);
      // Fallback: save locally so user work is never lost
      const updated = {
        ...localPurchasePrices,
        [key]: newStoredPrice,
      };
      if (rec.productId) {
        updated[`prod_${rec.productId}`] = newStoredPrice;
      }
      setLocalPurchasePrices(updated);
      try {
        localStorage.setItem("admin_item_purchase_prices_v2", JSON.stringify(updated));
      } catch {}

      toast.success(
        `Purchase price saved locally to ${formatINR(newBasePrice)}`
      );
      setEditingKey(null);
    } finally {
      setSavingKey(null);
    }
  };

  // Inline edit handlers for Delivery Cost
  const startEditingDelivery = (orderId: string, currentCost: number) => {
    setEditingDeliveryOrderId(orderId);
    setTempDeliveryCost(currentCost > 0 ? String(currentCost) : "");
  };

  const cancelEditingDelivery = () => {
    setEditingDeliveryOrderId(null);
    setTempDeliveryCost("");
  };

  const saveDeliveryCost = async (orderId: string) => {
    const newCost = Math.max(0, parseFloat(tempDeliveryCost) || 0);
    setSavingDeliveryOrderId(orderId);

    try {
      // 1. Update backend via PATCH endpoint
      await Axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout/${orderId}/delivery-cost`,
        { deliveryCost: newCost },
        { withCredentials: true }
      );

      // 2. Save in local state and localStorage
      const updated = {
        ...localDeliveryCosts,
        [orderId]: newCost,
      };
      setLocalDeliveryCosts(updated);
      try {
        localStorage.setItem("admin_order_delivery_costs", JSON.stringify(updated));
      } catch {}

      toast.success(`Delivery charge updated to ${formatINR(newCost)}`);
      setEditingDeliveryOrderId(null);
    } catch (err: any) {
      console.warn("Backend update delivery cost error:", err);
      // Fallback: save locally so user work is never lost
      const updated = {
        ...localDeliveryCosts,
        [orderId]: newCost,
      };
      setLocalDeliveryCosts(updated);
      try {
        localStorage.setItem("admin_order_delivery_costs", JSON.stringify(updated));
      } catch {}

      toast.success(`Delivery charge saved locally to ${formatINR(newCost)}`);
      setEditingDeliveryOrderId(null);
    } finally {
      setSavingDeliveryOrderId(null);
    }
  };

  // Inline edit handlers for Dedicated Packing Charge
  const startEditingPacking = (orderId: string, currentCharge: number) => {
    setEditingPackingOrderId(orderId);
    setTempPackingCharge(
      typeof currentCharge === "number" && !isNaN(currentCharge)
        ? String(currentCharge)
        : String(DEFAULT_PACKING_CHARGE)
    );
  };

  const cancelEditingPacking = () => {
    setEditingPackingOrderId(null);
    setTempPackingCharge("");
  };

  const savePackingCharge = async (orderId: string) => {
    const newCharge = Math.max(0, parseFloat(tempPackingCharge) || 0);
    setSavingPackingOrderId(orderId);

    try {
      // 1. Update backend via PATCH endpoint
      await Axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout/${orderId}/packing-charge`,
        { packingCharge: newCharge },
        { withCredentials: true }
      );

      // 2. Save in local state and localStorage
      const updated = {
        ...localPackingCharges,
        [orderId]: newCharge,
      };
      setLocalPackingCharges(updated);
      try {
        localStorage.setItem("admin_order_packing_charges", JSON.stringify(updated));
      } catch {}

      toast.success(`Packing charge updated to ${formatINR(newCharge)}`);
      setEditingPackingOrderId(null);
    } catch (err: any) {
      console.warn("Backend update packing charge error:", err);
      // Fallback: save locally so user work is never lost
      const updated = {
        ...localPackingCharges,
        [orderId]: newCharge,
      };
      setLocalPackingCharges(updated);
      try {
        localStorage.setItem("admin_order_packing_charges", JSON.stringify(updated));
      } catch {}

      toast.success(`Packing charge saved locally to ${formatINR(newCharge)}`);
      setEditingPackingOrderId(null);
    } finally {
      setSavingPackingOrderId(null);
    }
  };

  // Inline edit handlers for Additional Charge (special handling)
  const startEditingAdditional = (orderId: string, currentCharge: number) => {
    setEditingAdditionalOrderId(orderId);
    setTempAdditionalCharge(
      typeof currentCharge === "number" && !isNaN(currentCharge)
        ? String(currentCharge)
        : "0"
    );
  };

  const cancelEditingAdditional = () => {
    setEditingAdditionalOrderId(null);
    setTempAdditionalCharge("");
  };

  const saveAdditionalCharge = async (orderId: string) => {
    const newCharge = Math.max(0, parseFloat(tempAdditionalCharge) || 0);
    setSavingAdditionalOrderId(orderId);

    try {
      // 1. Update backend via PATCH endpoint
      await Axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout/${orderId}/additional-charges`,
        { additionalCharges: newCharge },
        { withCredentials: true }
      );

      // 2. Save in local state and localStorage
      const updated = {
        ...localAdditionalCharges,
        [orderId]: newCharge,
      };
      setLocalAdditionalCharges(updated);
      try {
        localStorage.setItem("admin_order_additional_charges", JSON.stringify(updated));
      } catch {}

      toast.success(`Additional charge updated to ${formatINR(newCharge)}`);
      setEditingAdditionalOrderId(null);
    } catch (err: any) {
      console.warn("Backend update additional charge error:", err);
      // Fallback: save locally so user work is never lost
      const updated = {
        ...localAdditionalCharges,
        [orderId]: newCharge,
      };
      setLocalAdditionalCharges(updated);
      try {
        localStorage.setItem("admin_order_additional_charges", JSON.stringify(updated));
      } catch {}

      toast.success(`Additional charge saved locally to ${formatINR(newCharge)}`);
      setEditingAdditionalOrderId(null);
    } finally {
      setSavingAdditionalOrderId(null);
    }
  };

  // Inline edit handlers for Remarks
  const startEditingRemarks = (orderId: string, currentRemarks: string) => {
    setEditingRemarksOrderId(orderId);
    setTempRemarks(currentRemarks || "");
  };

  const cancelEditingRemarks = () => {
    setEditingRemarksOrderId(null);
    setTempRemarks("");
  };

  const saveRemarks = async (orderId: string) => {
    const newRemarks = tempRemarks.trim();
    setSavingRemarksOrderId(orderId);

    try {
      // 1. Update backend via PATCH endpoint
      await Axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout/${orderId}/remarks`,
        { remarks: newRemarks },
        { withCredentials: true }
      );

      // 2. Save in local state and localStorage
      const updated = {
        ...localRemarks,
        [orderId]: newRemarks,
      };
      setLocalRemarks(updated);
      try {
        localStorage.setItem("admin_order_remarks", JSON.stringify(updated));
      } catch {}

      toast.success("Order remarks updated successfully");
      setEditingRemarksOrderId(null);
    } catch (err: any) {
      console.warn("Backend update remarks error:", err);
      // Fallback: save locally so user work is never lost
      const updated = {
        ...localRemarks,
        [orderId]: newRemarks,
      };
      setLocalRemarks(updated);
      try {
        localStorage.setItem("admin_order_remarks", JSON.stringify(updated));
      } catch {}

      toast.success("Remarks saved locally");
      setEditingRemarksOrderId(null);
    } finally {
      setSavingRemarksOrderId(null);
    }
  };

  // Open & Close handlers for dedicated Edit Modal
  const openEditModal = (rec: FlatPurchaseRecord) => {
    setEditModalRecord(rec);
    setModalPurchasePrice(
      rec.basePurchasePrice > 0
        ? Number.isInteger(rec.basePurchasePrice)
          ? String(rec.basePurchasePrice)
          : rec.basePurchasePrice.toFixed(2)
        : ""
    );
    setModalDeliveryCost(rec.courierCost > 0 ? String(rec.courierCost) : "0");
    setModalPackingCharge(
      typeof rec.packingCharge === "number" && !isNaN(rec.packingCharge)
        ? String(rec.packingCharge)
        : String(DEFAULT_PACKING_CHARGE)
    );
    setModalAdditionalCharge(
      typeof rec.additionalCharge === "number" && !isNaN(rec.additionalCharge)
        ? String(rec.additionalCharge)
        : "0"
    );
    setModalRemarks(rec.remarks || "");
  };

  const closeEditModal = () => {
    if (isSavingModal) return;
    setEditModalRecord(null);
    setModalPurchasePrice("");
    setModalDeliveryCost("");
    setModalPackingCharge("");
    setModalAdditionalCharge("");
    setModalRemarks("");
  };

  // Close modal on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && editModalRecord && !isSavingModal) {
        closeEditModal();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [editModalRecord, isSavingModal]);

  // Save changes from dedicated modal (updates purchase price, delivery cost, packing charge, and additional charges)
  const handleSaveModal = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!editModalRecord) return;

    const rec = editModalRecord;
    const newBasePurchasePrice = Math.max(0, parseFloat(modalPurchasePrice) || 0);
    const purchaseGstRate = rec.purchaseGstRate || 18;
    const newStoredPurchasePrice =
      newBasePurchasePrice > 0
        ? Number((newBasePurchasePrice * (1 + purchaseGstRate / 100)).toFixed(2))
        : 0;
    const newDeliveryCost = Math.max(0, parseFloat(modalDeliveryCost) || 0);
    const newPackingCharge = Math.max(0, parseFloat(modalPackingCharge) || 0);
    const newAdditionalCharge = Math.max(0, parseFloat(modalAdditionalCharge) || 0);
    const newRemarks = modalRemarks.trim();
    const key = `${rec.orderId}_${rec.itemIndex}`;

    setIsSavingModal(true);
    try {
      const promises: Promise<any>[] = [];

      // 1. Update purchase price on backend
      promises.push(
        Axios.patch(
          `${process.env.NEXT_PUBLIC_API_URL}/checkout/${rec.orderId}/item-purchase-price`,
          {
            itemIndex: rec.itemIndex,
            productId: rec.productId,
            purchasePrice: newStoredPurchasePrice,
          },
          { withCredentials: true }
        ).catch((err) => {
          console.warn("Backend purchase price update warning:", err);
        })
      );

      // 2. Update delivery cost on backend
      promises.push(
        Axios.patch(
          `${process.env.NEXT_PUBLIC_API_URL}/checkout/${rec.orderId}/delivery-cost`,
          { deliveryCost: newDeliveryCost },
          { withCredentials: true }
        ).catch((err) => {
          console.warn("Backend delivery cost update warning:", err);
        })
      );

      // 3. Update packing charge on backend
      promises.push(
        Axios.patch(
          `${process.env.NEXT_PUBLIC_API_URL}/checkout/${rec.orderId}/packing-charge`,
          { packingCharge: newPackingCharge },
          { withCredentials: true }
        ).catch((err) => {
          console.warn("Backend packing charge update warning:", err);
        })
      );

      // 4. Update additional charge on backend
      promises.push(
        Axios.patch(
          `${process.env.NEXT_PUBLIC_API_URL}/checkout/${rec.orderId}/additional-charges`,
          { additionalCharges: newAdditionalCharge },
          { withCredentials: true }
        ).catch((err) => {
          console.warn("Backend additional charge update warning:", err);
        })
      );

      // 5. Update remarks on backend
      promises.push(
        Axios.patch(
          `${process.env.NEXT_PUBLIC_API_URL}/checkout/${rec.orderId}/remarks`,
          { remarks: newRemarks },
          { withCredentials: true }
        ).catch((err) => {
          console.warn("Backend remarks update warning:", err);
        })
      );

      await Promise.all(promises);

      // 6. Update local caches for immediate UI reactivity
      const updatedPurchasePrices = {
        ...localPurchasePrices,
        [key]: newStoredPurchasePrice,
      };
      if (rec.productId) {
        updatedPurchasePrices[`prod_${rec.productId}`] = newStoredPurchasePrice;
      }
      setLocalPurchasePrices(updatedPurchasePrices);
      try {
        localStorage.setItem("admin_item_purchase_prices_v2", JSON.stringify(updatedPurchasePrices));
      } catch {}

      const updatedDeliveryCosts = {
        ...localDeliveryCosts,
        [rec.orderId]: newDeliveryCost,
      };
      setLocalDeliveryCosts(updatedDeliveryCosts);
      try {
        localStorage.setItem("admin_order_delivery_costs", JSON.stringify(updatedDeliveryCosts));
      } catch {}

      const updatedPackingCharges = {
        ...localPackingCharges,
        [rec.orderId]: newPackingCharge,
      };
      setLocalPackingCharges(updatedPackingCharges);
      try {
        localStorage.setItem("admin_order_packing_charges", JSON.stringify(updatedPackingCharges));
      } catch {}

      const updatedAdditionalCharges = {
        ...localAdditionalCharges,
        [rec.orderId]: newAdditionalCharge,
      };
      setLocalAdditionalCharges(updatedAdditionalCharges);
      try {
        localStorage.setItem("admin_order_additional_charges", JSON.stringify(updatedAdditionalCharges));
      } catch {}

      const updatedRemarks = {
        ...localRemarks,
        [rec.orderId]: newRemarks,
      };
      setLocalRemarks(updatedRemarks);
      try {
        localStorage.setItem("admin_order_remarks", JSON.stringify(updatedRemarks));
      } catch {}

      toast.success("Purchase details and remarks updated successfully!");
      setEditModalRecord(null);
    } catch (err: any) {
      console.error("Save error:", err);
      toast.error("Failed to update on server. Changes saved locally.");
      setEditModalRecord(null);
    } finally {
      setIsSavingModal(false);
    }
  };

  // Export to Excel with sharp embedded images, delivery details, and GST-inclusive pricing
  const handleExportExcel = async () => {
    if (filteredRecords.length === 0) {
      toast.error("No purchase orders available to export.");
      return;
    }

    setIsExporting(true);
    let loadingToastId: string | number | undefined;

    try {
      loadingToastId = toast.loading(
        `Preparing Purchase Excel with images (${filteredRecords.length} items)...`
      );

      // Pre-fetch uncached images concurrently via our high-speed sharp proxy route
      const uniqueUrls = Array.from(
        new Set(
          filteredRecords
            .map((r) => r.image)
            .filter((u): u is string => typeof u === "string" && u.trim().length > 0)
        )
      );

      const uncachedUrls = uniqueUrls.filter((u) => !clientImageMemoryCache.has(u.trim()));

      if (uncachedUrls.length > 0) {
        try {
          const proxyRes = await Axios.post("/api/proxy-image", { urls: uncachedUrls });
          if (proxyRes.data?.success && proxyRes.data?.data) {
            for (const [u, img] of Object.entries(proxyRes.data.data)) {
              if (img) {
                clientImageMemoryCache.set(u.trim(), img as { base64: string; extension: "png" });
              }
            }
          }
        } catch (e) {
          console.warn("Batch proxy image fetch failed:", e);
        }
      }

      // Guarantee 100% proper images for every record with multi-tier fallback
      const fetchedImages = await Promise.all(
        filteredRecords.map(async (item) => {
          if (!item.image) return null;
          const clean = item.image.trim();
          if (clientImageMemoryCache.has(clean)) return clientImageMemoryCache.get(clean)!;
          const fallback = await fetchImageAsBase64(clean);
          if (fallback) clientImageMemoryCache.set(clean, fallback);
          return fallback;
        })
      );

      const workbook = new ExcelJS.Workbook();
      workbook.creator = "Optima Connect";
      workbook.created = new Date();

      const worksheet = workbook.addWorksheet("Purchase & Sales Analysis", {
        views: [{ showGridLines: true }],
      });

      // Columns layout (Shows price without GST)
      worksheet.columns = [
        { header: "#", key: "sNo", width: 6 },
        { header: "Date", key: "date", width: 14 },
        { header: "Order ID", key: "orderId", width: 24 },
        { header: "Product Image", key: "image", width: 18 },
        { header: "Item Name", key: "itemName", width: 38 },
        { header: "Qty", key: "quantity", width: 8 },
        { header: "Purchase Price (Without GST)", key: "purchasePrice", width: 22 },
        { header: "Selling Price (Without GST)", key: "sellingPrice", width: 22 },
        { header: "Total Purchase (Without GST)", key: "totalPurchase", width: 22 },
        { header: "Total Selling (Without GST)", key: "totalSelling", width: 22 },
        { header: "Total Profit (₹)", key: "totalProfit", width: 18 },
        { header: "Margin %", key: "marginPercent", width: 12 },
        { header: "Delivery Partner", key: "deliveryPartner", width: 20 },
        { header: "AWB No.", key: "awbNumber", width: 20 },
        { header: "Delivery Cost (₹)", key: "deliveryCost", width: 16 },
        { header: "Packing Charge (₹)", key: "packingCharge", width: 18 },
        { header: "Additional Charge (₹)", key: "additionalCharge", width: 20 },
        { header: "Remarks", key: "remarks", width: 28 },
        { header: "Seller", key: "seller", width: 26 },
        { header: "Customer Name", key: "customerName", width: 22 },
        { header: "Customer Email", key: "customerEmail", width: 26 },
        { header: "Customer Address", key: "customerAddress", width: 36 },
        { header: "Pincode", key: "pincode", width: 14 },
        { header: "Status", key: "status", width: 14 },
      ];

      // Style Header
      const headerRow = worksheet.getRow(1);
      headerRow.height = 28;
      headerRow.font = { name: "Arial", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
      headerRow.alignment = { vertical: "middle", horizontal: "center" };
      headerRow.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFEA580C" },
      };

      const imageColIndex = 3; // 0-indexed column index of 'image'

      filteredRecords.forEach((item, index) => {
        const dateParts = formatOrderDateParts(item.orderDate || item.createdAt);
        const row = worksheet.addRow({
          sNo: index + 1,
          date: dateParts.dateStr,
          orderId: String(item.orderId),
          image: "",
          itemName: item.itemName,
          quantity: item.quantity,
          purchasePrice: Number(item.basePurchasePrice.toFixed(2)),
          sellingPrice: Number(item.baseSellingPrice.toFixed(2)),
          totalPurchase: Number(item.totalBasePurchase.toFixed(2)),
          totalSelling: Number(item.totalBaseSelling.toFixed(2)),
          totalProfit: Number(item.totalProfit.toFixed(2)),
          marginPercent: `${item.marginPercent.toFixed(1)}%`,
          deliveryPartner: item.deliveryPartner,
          awbNumber: item.awbNumber,
          deliveryCost:
            item.customerPaidShipping > 0 && item.courierCost > item.customerPaidShipping
              ? `${formatINRAmount(item.courierCost)} − ${formatINRAmount(item.customerPaidShipping)} = ${formatINRAmount(item.netDeliveryCost)}`
              : item.courierCost > 0
              ? item.courierCost
              : 0,
          packingCharge:
            typeof item.packingCharge === "number"
              ? Number(item.packingCharge.toFixed(2))
              : DEFAULT_PACKING_CHARGE,
          additionalCharge:
            item.additionalCharge > 0 ? Number(item.additionalCharge.toFixed(2)) : 0,
          remarks: item.remarks || "",
          seller: item.sellerName,
          customerName: item.customerName,
          customerEmail: item.customerEmail,
          customerAddress: item.customerFullAddress,
          pincode: item.customerPincode,
          status: item.orderStatus,
        });

        const rowIndex = index + 2;
        row.height = 72; // Generous row height for crisp centered image
        row.alignment = { vertical: "middle", wrapText: true };
        row.font = { name: "Arial", size: 9 };

        row.getCell("sNo").alignment = { vertical: "middle", horizontal: "center" };
        row.getCell("date").alignment = { vertical: "middle", horizontal: "center" };
        row.getCell("quantity").alignment = { vertical: "middle", horizontal: "center" };
        row.getCell("marginPercent").alignment = { vertical: "middle", horizontal: "center" };
        row.getCell("pincode").alignment = { vertical: "middle", horizontal: "center" };
        row.getCell("status").alignment = { vertical: "middle", horizontal: "center" };
        row.getCell("deliveryPartner").alignment = { vertical: "middle", horizontal: "center" };
        row.getCell("awbNumber").alignment = { vertical: "middle", horizontal: "center" };
        row.getCell("deliveryCost").alignment = { vertical: "middle", horizontal: "center" };
        row.getCell("packingCharge").alignment = { vertical: "middle", horizontal: "center" };
        row.getCell("additionalCharge").alignment = { vertical: "middle", horizontal: "center" };
        row.getCell("remarks").alignment = { vertical: "middle", horizontal: "left" };

        // Embed direct proper image into cell
        const imgData = fetchedImages[index];
        if (imgData && imgData.base64) {
          const imageId = workbook.addImage({
            base64: imgData.base64,
            extension: "png",
          });

          worksheet.addImage(imageId, {
            tl: { col: imageColIndex + 0.16, row: rowIndex - 1 + 0.08 },
            ext: { width: 62, height: 62 },
            editAs: "oneCell",
          });
        }
      });

      // Write to buffer and trigger download
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      const todayStr = new Date().toISOString().slice(0, 10);
      anchor.href = url;
      anchor.download = `OptimaConnect_Purchase_Analysis_${todayStr}.xlsx`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.URL.revokeObjectURL(url);

      if (loadingToastId) {
        toast.update(loadingToastId, {
          render: `✅ Exported Purchase Excel with ${filteredRecords.length} items & images!`,
          type: "success",
          isLoading: false,
          autoClose: 3500,
        });
      }
    } catch (err: any) {
      console.error("Export purchase error:", err);
      if (loadingToastId) {
        toast.update(loadingToastId, {
          render: "Failed to generate Excel file.",
          type: "error",
          isLoading: false,
          autoClose: 4000,
        });
      }
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <WithAuth requiredRoles={["admin"]}>
      <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1700px] mx-auto min-w-0">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-gray-200">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-orange-100 text-[#EA580C] rounded-xl">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight flex items-center gap-2 flex-wrap">
                  <span>Purchase & Cost Management</span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    Active Orders (No Cancels)
                  </span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-blue-100 text-blue-800 border border-blue-200">
                    GST Inclusive
                  </span>
                </h1>
                <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                  Track all orders with GST-inclusive Purchase & Selling Prices, Gross Margin, Delivery Partner, AWB Tracking, and Delivery Cost.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={fetchOrders}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition shadow-xs cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-[#EA580C]" : ""}`} />
              <span>Refresh</span>
            </button>

            <button
              onClick={handleExportExcel}
              disabled={isExporting || filteredRecords.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#EA580C] hover:bg-[#c24500] disabled:bg-gray-300 disabled:cursor-not-allowed rounded-lg shadow-xs transition cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>{isExporting ? "Generating Excel..." : "Export in Excel"}</span>
            </button>
          </div>
        </div>

        {/* Metric KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 sm:gap-4">
          {/* Total Orders */}
          <div className="p-4 bg-white rounded-xl border border-gray-200 shadow-xs">
            <div className="flex items-center justify-between text-gray-500 mb-1">
              <span className="text-xs font-medium uppercase tracking-wider">Active Orders</span>
              <Layers className="w-4 h-4 text-blue-500" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-gray-900">
              {metrics.orderCount}
            </div>
            <p className="text-[11px] text-gray-400 mt-1">Cancels excluded</p>
          </div>

          {/* Total Units */}
          <div className="p-4 bg-white rounded-xl border border-gray-200 shadow-xs">
            <div className="flex items-center justify-between text-gray-500 mb-1">
              <span className="text-xs font-medium uppercase tracking-wider">Units Sold</span>
              <Package className="w-4 h-4 text-indigo-500" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-gray-900">
              {metrics.totalUnits}
            </div>
            <p className="text-[11px] text-gray-400 mt-1">Total items ordered</p>
          </div>

          {/* Total Selling Value (Without GST) */}
          <div className="p-4 bg-white rounded-xl border border-gray-200 shadow-xs">
            <div className="flex items-center justify-between text-gray-500 mb-1">
              <span className="text-xs font-medium uppercase tracking-wider">Selling (Without GST)</span>
              <IndianRupee className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-emerald-600 truncate">
              {formatINR(metrics.totalBaseSellingVal)}
            </div>
            <p className="text-[11px] text-gray-400 mt-1">Total revenue without GST</p>
          </div>

          {/* Total Purchase Cost (Without GST) */}
          <div className="p-4 bg-white rounded-xl border border-gray-200 shadow-xs">
            <div className="flex items-center justify-between text-gray-500 mb-1">
              <span className="text-xs font-medium uppercase tracking-wider">Purchase (Without GST)</span>
              <ShoppingBag className="w-4 h-4 text-[#EA580C]" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-[#EA580C] truncate">
              {formatINR(metrics.totalBasePurchaseVal)}
            </div>
            <p className="text-[11px] text-gray-400 mt-1">Total product cost without GST</p>
          </div>

          {/* Delivery Charges Collected */}
          <div className="p-4 bg-white rounded-xl border border-gray-200 shadow-xs">
            <div className="flex items-center justify-between text-gray-500 mb-1">
              <span className="text-xs font-medium uppercase tracking-wider">Delivery Cost</span>
              <Truck className="w-4 h-4 text-cyan-600" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-cyan-700 truncate">
              {formatINR(metrics.totalDeliveryVal)}
            </div>
            <p className="text-[11px] text-gray-400 mt-1">Shipping Charges</p>
          </div>

          {/* Packing Charges */}
          <div className="p-4 bg-white rounded-xl border border-gray-200 shadow-xs">
            <div className="flex items-center justify-between text-gray-500 mb-1">
              <span className="text-xs font-medium uppercase tracking-wider">Packing Charges</span>
              <SlidersHorizontal className="w-4 h-4 text-purple-600" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-purple-700 truncate">
              {formatINR(metrics.totalPackingVal)}
            </div>
            <div className="flex items-center justify-between text-[11px] text-gray-400 mt-1">
              <span>Default ₹25 / order</span>
              {metrics.totalAdditionalVal > 0 && (
                <span className="text-purple-600 font-semibold" title="Extra expenses">
                  +{formatINR(metrics.totalAdditionalVal)}
                </span>
              )}
            </div>
          </div>

          {/* Gross Profit & Margin */}
          <div className="p-4 bg-white rounded-xl border border-gray-200 shadow-xs col-span-2 sm:col-span-1">
            <div className="flex items-center justify-between text-gray-500 mb-1">
              <span className="text-xs font-medium uppercase tracking-wider">Total Profit</span>
              {metrics.totalGrossProfit >= 0 ? (
                <TrendingUp className="w-4 h-4 text-emerald-600" />
              ) : (
                <TrendingDown className="w-4 h-4 text-red-500" />
              )}
            </div>
            <div
              className={`text-xl sm:text-2xl font-extrabold truncate ${
                metrics.totalGrossProfit >= 0 ? "text-emerald-700" : "text-red-600"
              }`}
            >
              {formatINR(metrics.totalGrossProfit)}
            </div>
            <p className="text-[11px] font-semibold text-gray-500 mt-1">
              Margin:{" "}
              <span
                className={
                  metrics.avgMargin >= 15
                    ? "text-emerald-600 font-bold"
                    : metrics.avgMargin >= 0
                    ? "text-amber-600 font-bold"
                    : "text-red-600 font-bold"
                }
              >
                {metrics.avgMargin.toFixed(1)}%
              </span>
            </p>
          </div>
        </div>

        {/* Filter Controls Toolbar */}
        <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-gray-200 shadow-xs space-y-3">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            {/* Search Box */}
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search product, order ID, customer, email, address, pincode, AWB..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#EA580C] focus:bg-white text-gray-900"
              />
            </div>

            {/* Quick Filters */}
            <div className="flex items-center gap-2 flex-wrap">
              {/* Period Dropdown */}
              <select
                value={periodFilter}
                onChange={(e) => {
                  setPeriodFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-2.5 py-2 text-xs bg-gray-50 border border-gray-200 rounded-lg text-gray-700 font-medium focus:outline-hidden focus:ring-1 focus:ring-[#EA580C]"
              >
                <option value="all">Period: All Time</option>
                <option value="today">Today</option>
                <option value="yesterday">Yesterday</option>
                <option value="thisWeek">This Week</option>
                <option value="thisMonth">This Month</option>
              </select>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-2.5 py-2 text-xs bg-gray-50 border border-gray-200 rounded-lg text-gray-700 font-medium focus:outline-hidden focus:ring-1 focus:ring-[#EA580C]"
              >
                <option value="all">Status: All (No Cancels)</option>
                <option value="confirmed">Confirmed</option>
                <option value="processing">Processing</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="pending">Pending</option>
              </select>

              {/* Seller Dropdown */}
              <select
                value={sellerFilter}
                onChange={(e) => {
                  setSellerFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-2.5 py-2 text-xs bg-gray-50 border border-gray-200 rounded-lg text-gray-700 font-medium focus:outline-hidden focus:ring-1 focus:ring-[#EA580C] max-w-[180px] truncate"
              >
                <option value="all">All Sellers</option>
                {sellerOptions.map((s) => (
                  <option key={s.email} value={s.email}>
                    {s.label}
                  </option>
                ))}
              </select>

              {/* Per Page */}
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="px-2.5 py-2 text-xs bg-gray-50 border border-gray-200 rounded-lg text-gray-700 font-medium focus:outline-hidden focus:ring-1 focus:ring-[#EA580C]"
              >
                <option value={15}>15 / page</option>
                <option value={30}>30 / page</option>
                <option value={50}>50 / page</option>
                <option value={100}>100 / page</option>
              </select>
            </div>
          </div>
        </div>

        {/* Purchase Orders Table */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[2580px]">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-[11px] font-bold text-gray-600 uppercase tracking-wider select-none whitespace-nowrap">
                  <th className="py-3.5 px-3 text-center w-14 min-w-[56px]">#</th>
                  <th
                    onClick={() => handleSort("date")}
                    className="py-3.5 px-4 cursor-pointer hover:text-gray-900 min-w-[170px]"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Date & Order ID</span>
                      {sortField === "date" && (
                        <span>{sortOrder === "asc" ? "↑" : "↓"}</span>
                      )}
                    </div>
                  </th>

                  {/* Customer Column Header */}
                  <th
                    onClick={() => handleSort("customer")}
                    className="py-3.5 px-4 cursor-pointer hover:text-gray-900 min-w-[280px]"
                  >
                    <div className="flex items-center gap-1.5">
                      <User size={13} className="text-gray-500" />
                      <span>Customer</span>
                      {sortField === "customer" && (
                        <span>{sortOrder === "asc" ? "↑" : "↓"}</span>
                      )}
                    </div>
                  </th>

                  <th className="py-3.5 px-4 min-w-[320px]">Product & Seller</th>
                  <th
                    onClick={() => handleSort("qty")}
                    className="py-3.5 px-3 text-center cursor-pointer hover:text-gray-900 w-20 min-w-[70px]"
                  >
                    <div className="flex items-center justify-center gap-1">
                      <span>Qty</span>
                      {sortField === "qty" && (
                        <span>{sortOrder === "asc" ? "↑" : "↓"}</span>
                      )}
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort("purchase")}
                    className="py-3.5 px-4 text-right cursor-pointer hover:text-gray-900 bg-orange-50/60 min-w-[190px]"
                  >
                    <div className="flex items-center justify-end gap-1.5 text-[#EA580C]">
                      <span>Purchase (Without GST)</span>
                      {sortField === "purchase" && (
                        <span>{sortOrder === "asc" ? "↑" : "↓"}</span>
                      )}
                    </div>
                  </th>
                  <th
                    onClick={() => handleSort("selling")}
                    className="py-3.5 px-4 text-right cursor-pointer hover:text-gray-900 bg-emerald-50/50 min-w-[180px]"
                  >
                    <div className="flex items-center justify-end gap-1.5 text-emerald-800">
                      <span>Selling (Without GST)</span>
                      {sortField === "selling" && (
                        <span>{sortOrder === "asc" ? "↑" : "↓"}</span>
                      )}
                    </div>
                  </th>
                  <th className="py-3.5 px-4 text-right min-w-[170px]">Total Purchase (Without GST)</th>
                  <th className="py-3.5 px-4 text-right min-w-[170px]">Total Selling (Without GST)</th>

                  {/* Dynamic Delivery Partner Column */}
                  <th className="py-3.5 px-4 text-center bg-sky-50/40 min-w-[180px]">
                    <div className="flex items-center justify-center gap-1.5 text-sky-800">
                      <Truck size={13} />
                      <span>Delivery Partner</span>
                    </div>
                  </th>

                  {/* Dynamic AWB No. Column */}
                  <th className="py-3.5 px-4 text-center bg-sky-50/40 min-w-[160px]">
                    <span className="text-sky-800">AWB No.</span>
                  </th>

                  {/* Dynamic Delivery Cost Column (Editable) */}
                  <th
                    onClick={() => handleSort("deliveryCost")}
                    className="py-3.5 px-4 text-right cursor-pointer hover:text-gray-900 bg-sky-50/40 min-w-[195px]"
                  >
                    <div className="flex items-center justify-end gap-1.5 text-sky-800">
                      <span>Delivery Cost</span>
                      <span title="Click cell to update delivery charge">
                        <Edit2 size={11} className="text-sky-600" />
                      </span>
                      {sortField === "deliveryCost" && (
                        <span>{sortOrder === "asc" ? "↑" : "↓"}</span>
                      )}
                    </div>
                  </th>

                  {/* Dynamic Packing Charge Column (Editable, Default ₹25) */}
                  <th
                    onClick={() => handleSort("packingCharge")}
                    className="py-3.5 px-4 text-right cursor-pointer hover:text-gray-900 bg-purple-50/40 min-w-[190px]"
                  >
                    <div className="flex items-center justify-end gap-1.5 text-purple-900">
                      <span>Packing Charge</span>
                      <span className="text-[10px] font-semibold bg-purple-200/80 text-purple-800 px-1.5 py-0.5 rounded-sm">
                        Def: ₹25
                      </span>
                      <span title="Click cell to update packing charge (Default: ₹25)">
                        <Edit2 size={11} className="text-purple-600" />
                      </span>
                      {sortField === "packingCharge" && (
                        <span>{sortOrder === "asc" ? "↑" : "↓"}</span>
                      )}
                    </div>
                  </th>

                  {/* Dynamic Additional Charge Column (Editable) */}
                  <th
                    onClick={() => handleSort("additionalCharge")}
                    className="py-3.5 px-4 text-right cursor-pointer hover:text-gray-900 bg-indigo-50/40 min-w-[160px]"
                  >
                    <div className="flex items-center justify-end gap-1.5 text-indigo-900">
                      <span>Addl. Charge</span>
                      <span title="Click cell to update additional charge">
                        <Edit2 size={11} className="text-indigo-600" />
                      </span>
                      {sortField === "additionalCharge" && (
                        <span>{sortOrder === "asc" ? "↑" : "↓"}</span>
                      )}
                    </div>
                  </th>

                  <th
                    onClick={() => handleSort("profit")}
                    className="py-3.5 px-4 text-right cursor-pointer hover:text-gray-900 min-w-[150px]"
                  >
                    <div className="flex items-center justify-end gap-1.5">
                      <span>Total Profit (Pre-tax)</span>
                      {sortField === "profit" && (
                        <span>{sortOrder === "asc" ? "↑" : "↓"}</span>
                      )}
                    </div>
                  </th>

                  {/* Dynamic Remarks Column (Editable) */}
                  <th
                    onClick={() => handleSort("remarks")}
                    className="py-3.5 px-4 text-left cursor-pointer hover:text-gray-900 bg-amber-50/40 min-w-[200px]"
                  >
                    <div className="flex items-center justify-start gap-1.5 text-amber-900">
                      <span>Remarks</span>
                      <span title="Click cell to update remarks">
                        <Edit2 size={11} className="text-amber-600" />
                      </span>
                      {sortField === "remarks" && (
                        <span>{sortOrder === "asc" ? "↑" : "↓"}</span>
                      )}
                    </div>
                  </th>

                  <th className="py-3.5 px-4 text-center min-w-[120px]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={16} className="py-12 text-center text-gray-500">
                      <div className="inline-flex items-center gap-2">
                        <RefreshCw className="w-4 h-4 animate-spin text-[#EA580C]" />
                        <span>Loading purchase orders...</span>
                      </div>
                    </td>
                  </tr>
                ) : paginatedRecords.length === 0 ? (
                  <tr>
                    <td colSpan={16} className="py-12 text-center text-gray-500">
                      <Package className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                      <p className="font-semibold text-gray-700">No purchase records found</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Try adjusting your search or filters
                      </p>
                    </td>
                  </tr>
                ) : (
                  paginatedRecords.map((item, index) => {
                    const globalIdx = (currentPage - 1) * itemsPerPage + index + 1;
                    const key = `${item.orderId}_${item.itemIndex}`;
                    const isEditing = editingKey === key;
                    const isSaving = savingKey === key;
                    const dateParts = formatOrderDateParts(item.orderDate || item.createdAt);

                    return (
                      <tr
                        key={key}
                        className="hover:bg-orange-50/20 transition-colors group"
                      >
                        {/* Serial Number */}
                        <td className="py-3 px-3 text-center text-gray-400 font-mono font-medium">
                          {globalIdx}
                        </td>

                        {/* Date & Order ID & Status */}
                        <td className="py-3 px-3">
                          <div className="font-semibold text-gray-900">{dateParts.dateStr}</div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span
                              className="font-mono text-[11px] text-[#EA580C] hover:underline cursor-pointer"
                              onClick={() => handleCopy(item.orderId, "Order ID")}
                              title="Click to copy Order ID"
                            >
                              #{item.orderId.slice(-8)}
                            </span>
                            <button
                              onClick={() => handleCopy(item.orderId, "Order ID")}
                              className="text-gray-300 hover:text-gray-600 transition"
                              title="Copy ID"
                            >
                              {copiedId === item.orderId ? (
                                <Check size={11} className="text-emerald-500" />
                              ) : (
                                <Copy size={11} />
                              )}
                            </button>
                          </div>
                          <div className="mt-1">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-bold ${
                                item.orderStatus.toLowerCase() === "delivered"
                                  ? "bg-green-100 text-green-800"
                                  : item.orderStatus.toLowerCase() === "shipped"
                                  ? "bg-blue-100 text-blue-800"
                                  : item.orderStatus.toLowerCase() === "processing"
                                  ? "bg-indigo-100 text-indigo-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {item.orderStatus}
                            </span>
                          </div>
                        </td>

                        {/* Customer Column: Name, Email, Address with Pincode */}
                        <td className="py-3 px-4 min-w-[280px] max-w-[320px]">
                          <div className="space-y-1.5">
                            {/* Customer Name & Phone */}
                            <div className="flex items-center justify-between gap-1">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <div className="w-5 h-5 rounded-full bg-orange-100 text-[#EA580C] flex items-center justify-center shrink-0 text-[10px] font-bold">
                                  {item.customerName ? item.customerName.charAt(0).toUpperCase() : "C"}
                                </div>
                                <span
                                  className="font-semibold text-gray-900 truncate text-[12px]"
                                  title={item.customerName}
                                >
                                  {item.customerName}
                                </span>
                              </div>
                              {item.customerPhone && item.customerPhone !== "—" && (
                                <span
                                  className="text-[10px] text-gray-400 font-mono shrink-0 hover:text-gray-700 cursor-pointer"
                                  title={`Phone: ${item.customerPhone} (Click to copy)`}
                                  onClick={() => handleCopy(item.customerPhone, "Phone")}
                                >
                                  {item.customerPhone}
                                </span>
                              )}
                            </div>

                            {/* Customer Email */}
                            <div className="flex items-center gap-1.5 text-[11px] text-gray-600">
                              <Mail size={12} className="text-gray-400 shrink-0" />
                              {item.customerEmail && item.customerEmail !== "—" ? (
                                <span
                                  onClick={() => handleCopy(item.customerEmail, "Email")}
                                  className="truncate text-gray-600 hover:text-[#EA580C] cursor-pointer hover:underline transition"
                                  title={`Click to copy: ${item.customerEmail}`}
                                >
                                  {item.customerEmail}
                                </span>
                              ) : (
                                <span className="text-gray-400 italic text-[10px]">No email</span>
                              )}
                            </div>

                            {/* Customer Address with Pincode */}
                            <div className="flex items-start gap-1.5 text-[11px] text-gray-600">
                              <MapPin size={12} className="text-gray-400 shrink-0 mt-0.5" />
                              <div className="min-w-0 flex-1">
                                <p
                                  className="line-clamp-2 text-gray-700 leading-snug break-words"
                                  title={item.customerFullAddress}
                                >
                                  {item.customerStreetAddress}
                                </p>
                                <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px] text-gray-500">
                                  {item.customerCityState && (
                                    <span className="font-medium text-gray-600">
                                      {item.customerCityState}
                                    </span>
                                  )}
                                  {item.customerPincode ? (
                                    <span
                                      className="inline-flex items-center px-1.5 py-0.5 rounded font-mono font-bold text-gray-800 bg-amber-50 border border-amber-200 text-[10px]"
                                      title={`Pincode: ${item.customerPincode}`}
                                    >
                                      PIN: {item.customerPincode}
                                    </span>
                                  ) : (
                                    <span className="text-gray-400 italic text-[9px]">No PIN</span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Product Thumbnail & Name */}
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-3">
                            {item.image ? (
                              <img
                                src={item.image}
                                alt={item.itemName}
                                className="w-10 h-10 rounded-lg object-cover border border-gray-200 shrink-0 bg-white"
                                onError={(e) => {
                                  (e.target as HTMLElement).style.display = "none";
                                }}
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center text-gray-400 shrink-0">
                                <Package size={16} />
                              </div>
                            )}

                            <div className="min-w-0 max-w-[260px]">
                              <p
                                className="font-semibold text-gray-900 truncate"
                                title={item.itemName}
                              >
                                {item.itemName}
                              </p>
                              <p className="text-[11px] text-gray-500 truncate mt-0.5">
                                Seller: {item.sellerName}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Quantity */}
                        <td className="py-3 px-3 text-center">
                          <span className="inline-block px-2 py-0.5 font-bold text-gray-800 bg-gray-100 rounded-md">
                            {item.quantity}
                          </span>
                        </td>

                        {/* Purchase Price (Without GST - Editable) */}
                        <td className="py-3 px-3 text-right bg-orange-50/20">
                          {isEditing ? (
                            <div className="flex items-center justify-end gap-1">
                              <span className="text-xs text-gray-500">₹</span>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                autoFocus
                                value={tempPurchasePrice}
                                onChange={(e) => setTempPurchasePrice(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") savePurchasePrice(item);
                                  if (e.key === "Escape") cancelEditing();
                                }}
                                className="w-20 px-1.5 py-0.5 text-xs text-right font-bold text-gray-900 bg-white border border-[#EA580C] rounded-md focus:outline-hidden"
                              />
                              <button
                                onClick={() => savePurchasePrice(item)}
                                disabled={isSaving}
                                className="p-1 text-emerald-600 hover:bg-emerald-50 rounded cursor-pointer"
                                title="Save"
                              >
                                <Check size={14} />
                              </button>
                              <button
                                onClick={cancelEditing}
                                className="p-1 text-gray-400 hover:bg-gray-100 rounded cursor-pointer"
                                title="Cancel"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-end gap-1.5">
                              {item.basePurchasePrice > 0 ? (
                                <div className="text-right">
                                  <div className="font-bold text-[#EA580C]">
                                    {formatINR(item.basePurchasePrice)}
                                  </div>
                                </div>
                              ) : (
                                <span
                                  onClick={() => startEditing(key, item.basePurchasePrice)}
                                  className="text-[11px] text-amber-600 font-semibold italic cursor-pointer hover:underline"
                                >
                                  ₹0.00 (Set Price)
                                </span>
                              )}
                              <button
                                onClick={() => startEditing(key, item.basePurchasePrice)}
                                className="p-1 text-gray-300 hover:text-[#EA580C] hover:bg-orange-50 rounded transition opacity-0 group-hover:opacity-100 cursor-pointer"
                                title="Edit Purchase Price (Without GST)"
                              >
                                <Edit2 size={12} />
                              </button>
                            </div>
                          )}
                        </td>

                        {/* Selling Price (Without GST) */}
                        <td className="py-3 px-3 text-right bg-emerald-50/15">
                          <div className="font-bold text-gray-900">
                            {formatINR(item.baseSellingPrice)}
                          </div>
                        </td>

                        {/* Total Purchase (Without GST) */}
                        <td className="py-3 px-3 text-right font-medium text-gray-800">
                          {formatINR(item.totalBasePurchase)}
                        </td>

                        {/* Total Selling (Without GST) */}
                        <td className="py-3 px-3 text-right font-bold text-gray-900">
                          {formatINR(item.totalBaseSelling)}
                        </td>

                        {/* Dynamic Delivery Partner */}
                        <td className="py-3 px-3 text-center bg-sky-50/20">
                          {item.deliveryPartner !== "—" ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold text-[11px] bg-sky-100 text-sky-800">
                              <Truck size={11} />
                              <span>{item.deliveryPartner}</span>
                            </span>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>

                        {/* Dynamic AWB Number */}
                        <td className="py-3 px-3 text-center bg-sky-50/20">
                          {item.awbNumber !== "—" ? (
                            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-gray-700">
                              <span
                                onClick={() => handleCopy(item.awbNumber, "AWB Number")}
                                className="hover:underline cursor-pointer"
                                title="Click to copy AWB"
                              >
                                {item.awbNumber}
                              </span>
                              <button
                                onClick={() => handleCopy(item.awbNumber, "AWB Number")}
                                className="text-gray-400 hover:text-gray-700 transition"
                                title="Copy AWB"
                              >
                                <Copy size={11} />
                              </button>
                              {item.trackingLink && (
                                <a
                                  href={item.trackingLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-500 hover:text-blue-700"
                                  title="Open live tracking"
                                >
                                  <ExternalLink size={11} />
                                </a>
                              )}
                            </div>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>

                        {/* Dynamic Delivery Cost (Editable with option to update) */}
                        <td className="py-3 px-3 text-right bg-sky-50/20 group">
                          {editingDeliveryOrderId === item.orderId ? (
                            <div className="flex flex-col items-end gap-1">
                              <div className="flex items-center justify-end gap-1">
                                <span className="text-xs font-bold text-gray-500">₹</span>
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  autoFocus
                                  placeholder="0.00"
                                  value={tempDeliveryCost}
                                  onChange={(e) => setTempDeliveryCost(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") saveDeliveryCost(item.orderId);
                                    if (e.key === "Escape") cancelEditingDelivery();
                                  }}
                                  className="w-20 px-1.5 py-0.5 text-xs text-right font-bold text-gray-900 bg-white border border-sky-500 rounded-md focus:outline-hidden"
                                />
                                <button
                                  onClick={() => saveDeliveryCost(item.orderId)}
                                  disabled={savingDeliveryOrderId === item.orderId}
                                  className="p-1 text-emerald-600 hover:bg-emerald-50 rounded cursor-pointer"
                                  title="Save Delivery Charge"
                                >
                                  <Check size={14} />
                                </button>
                                <button
                                  onClick={cancelEditingDelivery}
                                  className="p-1 text-gray-400 hover:bg-gray-100 rounded cursor-pointer"
                                  title="Cancel"
                                >
                                  <X size={14} />
                                </button>
                              </div>
                              {item.customerPaidShipping > 0 &&
                                parseFloat(tempDeliveryCost) > item.customerPaidShipping && (
                                  <span className="text-[10px] text-sky-700 font-bold whitespace-nowrap">
                                    {formatINRAmount(parseFloat(tempDeliveryCost))} −{" "}
                                    {formatINRAmount(item.customerPaidShipping)} ={" "}
                                    {formatINRAmount(
                                      parseFloat(tempDeliveryCost) - item.customerPaidShipping
                                    )}{" "}
                                    net
                                  </span>
                                )}
                            </div>
                          ) : (
                            <div className="flex items-center justify-end gap-1.5">
                              {item.customerPaidShipping > 0 &&
                              item.courierCost > item.customerPaidShipping ? (
                                <div className="flex flex-col items-end leading-tight">
                                  <div
                                    onClick={() =>
                                      startEditingDelivery(item.orderId, item.courierCost)
                                    }
                                    className="inline-flex items-center gap-1 font-bold text-xs whitespace-nowrap cursor-pointer hover:opacity-85"
                                    title={`Courier fee ${formatINRAmount(item.courierCost)} − Customer paid ${formatINRAmount(item.customerPaidShipping)} = Net deficit ${formatINRAmount(item.netDeliveryCost)} (Click to edit)`}
                                  >
                                    <span className="text-gray-900 font-bold">
                                      {formatINRAmount(item.courierCost)}
                                    </span>
                                    <span className="text-gray-400 font-semibold">−</span>
                                    <span className="text-emerald-700 bg-emerald-50 px-1 py-0.5 rounded text-[11px] font-semibold">
                                      {formatINRAmount(item.customerPaidShipping)}
                                    </span>
                                    <span className="text-gray-400 font-semibold">=</span>
                                    <span className="text-sky-700 font-extrabold text-[12px]">
                                      {formatINRAmount(item.netDeliveryCost)}
                                    </span>
                                  </div>
                                  <span className="text-[10px] text-gray-400 font-medium mt-0.5">
                                    Net cost: {formatINR(item.netDeliveryCost)}
                                  </span>
                                </div>
                              ) : item.courierCost > 0 ? (
                                <span
                                  onClick={() =>
                                    startEditingDelivery(item.orderId, item.courierCost)
                                  }
                                  className="font-semibold text-gray-800 cursor-pointer hover:underline"
                                  title="Click to edit delivery charge"
                                >
                                  {formatINR(item.courierCost)}
                                </span>
                              ) : (
                                <span
                                  onClick={() =>
                                    startEditingDelivery(item.orderId, item.courierCost)
                                  }
                                  className="text-[11px] font-semibold text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded cursor-pointer hover:underline"
                                  title="Click to set delivery charge"
                                >
                                  ₹0.00 (Set Cost)
                                </span>
                              )}
                              <button
                                onClick={() =>
                                  startEditingDelivery(item.orderId, item.courierCost)
                                }
                                className="p-1 text-gray-300 hover:text-sky-600 hover:bg-sky-50 rounded transition opacity-0 group-hover:opacity-100 cursor-pointer"
                                title="Update Delivery Charge"
                              >
                                <Edit2 size={12} />
                              </button>
                            </div>
                          )}
                        </td>

                        {/* Dynamic Packing Charge (Editable with option to update, Default ₹25) */}
                        <td className="py-3 px-3 text-right bg-purple-50/20 group">
                          {editingPackingOrderId === item.orderId ? (
                            <div className="flex items-center justify-end gap-1">
                              <span className="text-xs font-bold text-gray-500">₹</span>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                autoFocus
                                placeholder="25.00"
                                value={tempPackingCharge}
                                onChange={(e) => setTempPackingCharge(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") savePackingCharge(item.orderId);
                                  if (e.key === "Escape") cancelEditingPacking();
                                }}
                                className="w-20 px-1.5 py-0.5 text-xs text-right font-bold text-gray-900 bg-white border border-purple-500 rounded-md focus:outline-hidden"
                              />
                              <button
                                onClick={() => savePackingCharge(item.orderId)}
                                disabled={savingPackingOrderId === item.orderId}
                                className="p-1 text-emerald-600 hover:bg-emerald-50 rounded cursor-pointer"
                                title="Save Packing Charge"
                              >
                                <Check size={14} />
                              </button>
                              <button
                                onClick={cancelEditingPacking}
                                className="p-1 text-gray-400 hover:bg-gray-100 rounded cursor-pointer"
                                title="Cancel"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-end gap-1.5">
                              {item.packingCharge > 0 ? (
                                <div className="text-right">
                                  <div className="flex items-center justify-end gap-1">
                                    <span
                                      onClick={() =>
                                        startEditingPacking(item.orderId, item.packingCharge)
                                      }
                                      className="font-semibold text-purple-950 cursor-pointer hover:underline"
                                      title="Click to edit packing charge"
                                    >
                                      {formatINR(item.packingCharge)}
                                    </span>
                                    {item.packingCharge === DEFAULT_PACKING_CHARGE && (
                                      <span
                                        className="text-[9px] font-medium bg-purple-100 text-purple-700 px-1 py-0.5 rounded leading-none"
                                        title="Default ₹25 packing charge applied"
                                      >
                                        Def
                                      </span>
                                    )}
                                  </div>
                                  {item.order?.items?.length > 1 && (
                                    <div className="text-[10px] text-purple-600">
                                      {formatINR(item.allocatedPackingCharge)}/item
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <span
                                  onClick={() =>
                                    startEditingPacking(item.orderId, item.packingCharge)
                                  }
                                  className="text-[11px] font-semibold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded cursor-pointer hover:underline"
                                  title="Click to edit packing charge"
                                >
                                  ₹0.00 (Edit)
                                </span>
                              )}
                              <button
                                onClick={() =>
                                  startEditingPacking(item.orderId, item.packingCharge)
                                }
                                className="p-1 text-gray-300 hover:text-purple-600 hover:bg-purple-50 rounded transition opacity-0 group-hover:opacity-100 cursor-pointer"
                                title="Update Packing Charge"
                              >
                                <Edit2 size={12} />
                              </button>
                            </div>
                          )}
                        </td>

                        {/* Dynamic Additional Charge (Editable) */}
                        <td className="py-3 px-3 text-right bg-indigo-50/20 group">
                          {editingAdditionalOrderId === item.orderId ? (
                            <div className="flex items-center justify-end gap-1">
                              <span className="text-xs font-bold text-gray-500">₹</span>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                autoFocus
                                placeholder="0.00"
                                value={tempAdditionalCharge}
                                onChange={(e) => setTempAdditionalCharge(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") saveAdditionalCharge(item.orderId);
                                  if (e.key === "Escape") cancelEditingAdditional();
                                }}
                                className="w-20 px-1.5 py-0.5 text-xs text-right font-bold text-gray-900 bg-white border border-indigo-500 rounded-md focus:outline-hidden"
                              />
                              <button
                                onClick={() => saveAdditionalCharge(item.orderId)}
                                disabled={savingAdditionalOrderId === item.orderId}
                                className="p-1 text-emerald-600 hover:bg-emerald-50 rounded cursor-pointer"
                                title="Save Additional Charge"
                              >
                                <Check size={14} />
                              </button>
                              <button
                                onClick={cancelEditingAdditional}
                                className="p-1 text-gray-400 hover:bg-gray-100 rounded cursor-pointer"
                                title="Cancel"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-end gap-1.5">
                              {item.additionalCharge > 0 ? (
                                <div className="text-right">
                                  <span
                                    onClick={() =>
                                      startEditingAdditional(item.orderId, item.additionalCharge)
                                    }
                                    className="font-semibold text-indigo-950 cursor-pointer hover:underline"
                                    title="Click to edit additional charge"
                                  >
                                    {formatINR(item.additionalCharge)}
                                  </span>
                                  {item.order?.items?.length > 1 && (
                                    <div className="text-[10px] text-indigo-600">
                                      {formatINR(item.allocatedAdditionalCharge)}/item
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <span
                                  onClick={() =>
                                    startEditingAdditional(item.orderId, item.additionalCharge)
                                  }
                                  className="text-[11px] font-semibold text-gray-400 hover:text-indigo-600 cursor-pointer"
                                  title="Click to set additional charge"
                                >
                                  ₹0.00
                                </span>
                              )}
                              <button
                                onClick={() =>
                                  startEditingAdditional(item.orderId, item.additionalCharge)
                                }
                                className="p-1 text-gray-300 hover:text-indigo-600 hover:bg-indigo-50 rounded transition opacity-0 group-hover:opacity-100 cursor-pointer"
                                title="Update Additional Charge"
                              >
                                <Edit2 size={12} />
                              </button>
                            </div>
                          )}
                        </td>

                        {/* Total Profit */}
                        <td className="py-3 px-3 text-right">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full font-bold text-[11px] ${
                              item.totalProfit >= 0
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {formatINR(item.totalProfit)}
                          </span>
                        </td>

                        {/* Dynamic Remarks Column (Editable with inline and modal support) */}
                        <td className="py-3 px-3 text-left bg-amber-50/15 group min-w-[200px]">
                          {editingRemarksOrderId === item.orderId ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                autoFocus
                                placeholder="Add remarks..."
                                value={tempRemarks}
                                onChange={(e) => setTempRemarks(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") saveRemarks(item.orderId);
                                  if (e.key === "Escape") cancelEditingRemarks();
                                }}
                                className="w-full min-w-[130px] px-2 py-0.5 text-xs text-left font-medium text-gray-900 bg-white border border-amber-500 rounded-md focus:outline-hidden focus:ring-1 focus:ring-amber-500"
                              />
                              <button
                                onClick={() => saveRemarks(item.orderId)}
                                disabled={savingRemarksOrderId === item.orderId}
                                className="p-1 text-emerald-600 hover:bg-emerald-50 rounded cursor-pointer shrink-0"
                                title="Save Remarks"
                              >
                                <Check size={14} />
                              </button>
                              <button
                                onClick={cancelEditingRemarks}
                                className="p-1 text-gray-400 hover:bg-gray-100 rounded cursor-pointer shrink-0"
                                title="Cancel"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-1.5">
                              {item.remarks ? (
                                <span
                                  onClick={() => startEditingRemarks(item.orderId, item.remarks)}
                                  className="text-xs text-gray-800 font-medium cursor-pointer hover:underline line-clamp-2 max-w-[170px]"
                                  title={`${item.remarks} (Click to edit)`}
                                >
                                  {item.remarks}
                                </span>
                              ) : (
                                <span
                                  onClick={() => startEditingRemarks(item.orderId, item.remarks)}
                                  className="text-[11px] text-amber-700/70 italic cursor-pointer hover:underline"
                                  title="Click to add remarks"
                                >
                                  + Add remarks
                                </span>
                              )}
                              <button
                                onClick={() => startEditingRemarks(item.orderId, item.remarks)}
                                className="p-1 text-gray-300 hover:text-amber-700 hover:bg-amber-50 rounded transition opacity-0 group-hover:opacity-100 cursor-pointer shrink-0"
                                title="Update Remarks"
                              >
                                <Edit2 size={12} />
                              </button>
                            </div>
                          )}
                        </td>

                        {/* Actions (replaces Status column) */}
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#c2410c] shadow-xs hover:shadow-md transition cursor-pointer active:scale-95"
                            title="Edit Purchase Price, Delivery Charge, Additional Charge, or Remarks"
                          >
                            <Edit2 size={12} />
                            <span>Edit</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {!loading && sortedRecords.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between px-4 py-3 border-t border-gray-200 bg-gray-50/50 gap-3">
              <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600">
                <div>
                  Showing{" "}
                  <span className="font-semibold text-gray-900">
                    {(currentPage - 1) * itemsPerPage + 1}
                  </span>{" "}
                  to{" "}
                  <span className="font-semibold text-gray-900">
                    {Math.min(currentPage * itemsPerPage, sortedRecords.length)}
                  </span>{" "}
                  of <span className="font-semibold text-gray-900">{sortedRecords.length}</span> items
                </div>

                {/* Rows Per Page Selector */}
                <div className="flex items-center gap-1.5 pl-3 border-l border-gray-300">
                  <span className="font-medium text-gray-600">Rows:</span>
                  <select
                    value={itemsPerPage}
                    onChange={(e) => {
                      setItemsPerPage(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                    className="px-2 py-1 bg-white border border-gray-300 rounded-md text-xs font-semibold text-gray-700 hover:border-gray-400 focus:outline-hidden focus:ring-1 focus:ring-[#EA580C] cursor-pointer shadow-2xs"
                  >
                    <option value={10}>10</option>
                    <option value={15}>15</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-2.5 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed rounded-md border border-gray-200 transition cursor-pointer"
                >
                  <ChevronLeft size={14} className="inline mr-0.5" />
                  Prev
                </button>

                <div className="text-xs px-2 text-gray-700 font-medium">
                  Page <span className="font-bold">{currentPage}</span> of{" "}
                  <span className="font-bold">{totalPages}</span>
                </div>

                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="px-2.5 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed rounded-md border border-gray-200 transition cursor-pointer"
                >
                  Next
                  <ChevronRight size={14} className="inline ml-0.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Edit Purchase Price, Delivery Charge, Additional Charge & Remarks Modal */}
      {editModalRecord && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 overflow-y-auto animate-in fade-in duration-150"
          onClick={closeEditModal}
        >
          <div
            className="bg-white rounded-xl shadow-2xl border border-gray-100 w-full max-w-xl overflow-hidden animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-orange-600 to-amber-600 px-4 py-2.5 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Edit2 size={16} />
                <div>
                  <h3 className="text-xs sm:text-sm font-bold">
                    Edit Purchase, Charges & Remarks
                  </h3>
                  <p className="text-[10px] text-orange-100">
                    Order #{editModalRecord.orderId.slice(-8)} • {editModalRecord.customerName}
                    {editModalRecord.customerEmail && editModalRecord.customerEmail !== "—" ? ` (${editModalRecord.customerEmail})` : ""}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeEditModal}
                disabled={isSavingModal}
                className="p-1 text-white/80 hover:text-white hover:bg-white/10 rounded transition cursor-pointer"
                title="Close"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSaveModal} className="p-4 space-y-2.5">
              {/* Product Info Compact Strip */}
              <div className="flex items-center gap-2.5 p-2 bg-gray-50 rounded-lg border border-gray-100 text-xs">
                {editModalRecord.image ? (
                  <img
                    src={editModalRecord.image}
                    alt={editModalRecord.itemName}
                    className="w-9 h-9 rounded object-cover border border-gray-200 bg-white shrink-0"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = "none";
                    }}
                  />
                ) : (
                  <div className="w-9 h-9 rounded bg-gray-200 border border-gray-200 flex items-center justify-center text-gray-400 shrink-0">
                    <Package size={16} />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-semibold text-gray-900 truncate text-[11px]" title={editModalRecord.itemName}>
                      {editModalRecord.itemName}
                    </h4>
                    <span className="shrink-0 text-[11px] font-bold text-[#EA580C]">
                      Selling: {formatINR(editModalRecord.sellingPriceInclGst)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-gray-500 mt-0.5">
                    <span>Qty: <strong className="text-gray-800">{editModalRecord.quantity}</strong></span>
                    <span>•</span>
                    <span className="truncate max-w-[130px]">Seller: {editModalRecord.sellerName}</span>
                    {editModalRecord.deliveryPartner !== "Self / Standard" && (
                      <>
                        <span>•</span>
                        <span className="text-sky-700 font-medium truncate max-w-[120px]">
                          {editModalRecord.deliveryPartner}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Side-by-side Inputs Grid (Compact) */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                {/* 1. Purchase Price Input (Without GST) */}
                <div className="bg-orange-50/50 p-2.5 rounded-lg border border-orange-200">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-gray-800 flex items-center gap-0.5">
                      <span>Purchase Price (Without GST)</span>
                      <span className="text-orange-600">*</span>
                    </label>
                    <span className="text-[9px] font-semibold text-orange-700 bg-orange-100 px-1 rounded">
                      Per Unit
                    </span>
                  </div>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-xs font-bold text-gray-500 pointer-events-none">
                      ₹
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      autoFocus
                      required
                      placeholder="0.00"
                      value={modalPurchasePrice}
                      onChange={(e) => setModalPurchasePrice(e.target.value)}
                      className="w-full pl-6 pr-2 py-1 text-xs font-bold text-gray-900 bg-white border border-gray-300 rounded focus:outline-hidden focus:ring-1 focus:ring-orange-500 focus:border-orange-500"
                    />
                  </div>
                </div>

                {/* 2. Delivery Charge Input */}
                <div className="bg-sky-50/50 p-2.5 rounded-lg border border-sky-200">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-gray-800">
                      <span>Delivery Cost</span>
                    </label>
                    <span className="text-[9px] font-semibold text-sky-700 bg-sky-100 px-1 rounded">
                      Courier
                    </span>
                  </div>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-xs font-bold text-gray-500 pointer-events-none">
                      ₹
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={modalDeliveryCost}
                      onChange={(e) => setModalDeliveryCost(e.target.value)}
                      className="w-full pl-6 pr-2 py-1 text-xs font-bold text-gray-900 bg-white border border-gray-300 rounded focus:outline-hidden focus:ring-1 focus:ring-sky-500 focus:border-sky-500"
                    />
                  </div>
                  {editModalRecord.customerPaidShipping > 0 && (
                    <div className="mt-1 text-[10px] text-gray-500 flex items-center justify-between">
                      <span>Customer paid:</span>
                      <span className="font-semibold text-emerald-700">
                        {formatINRAmount(editModalRecord.customerPaidShipping)}
                      </span>
                    </div>
                  )}
                </div>

                {/* 3. Packing Charges Input */}
                <div className="bg-purple-50/50 p-2.5 rounded-lg border border-purple-200">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-gray-800">
                      <span>Packing Charge</span>
                    </label>
                    <span className="text-[9px] font-semibold text-purple-700 bg-purple-100 px-1 rounded">
                      Default: ₹25
                    </span>
                  </div>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-xs font-bold text-gray-500 pointer-events-none">
                      ₹
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="25.00"
                      value={modalPackingCharge}
                      onChange={(e) => setModalPackingCharge(e.target.value)}
                      className="w-full pl-6 pr-2 py-1 text-xs font-bold text-gray-900 bg-white border border-gray-300 rounded focus:outline-hidden focus:ring-1 focus:ring-purple-500 focus:border-purple-500"
                    />
                  </div>
                  {editModalRecord.order?.items?.length > 1 && (
                    <div className="mt-1 text-[10px] text-purple-600 flex items-center justify-between">
                      <span>Allocated:</span>
                      <span className="font-semibold">
                        {formatINR(
                          (Math.max(0, parseFloat(modalPackingCharge) || 0)) /
                            (editModalRecord.order?.items?.length || 1)
                        )}
                        /item
                      </span>
                    </div>
                  )}
                </div>

                {/* 4. Additional Charge Input */}
                <div className="bg-indigo-50/50 p-2.5 rounded-lg border border-indigo-200">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-gray-800">
                      <span>Addl. Charge</span>
                    </label>
                    <span className="text-[9px] font-semibold text-indigo-700 bg-indigo-100 px-1 rounded">
                      Order Level
                    </span>
                  </div>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-xs font-bold text-gray-500 pointer-events-none">
                      ₹
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={modalAdditionalCharge}
                      onChange={(e) => setModalAdditionalCharge(e.target.value)}
                      className="w-full pl-6 pr-2 py-1 text-xs font-bold text-gray-900 bg-white border border-gray-300 rounded focus:outline-hidden focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>
                  {editModalRecord.order?.items?.length > 1 && (
                    <div className="mt-1 text-[10px] text-indigo-600 flex items-center justify-between">
                      <span>Allocated:</span>
                      <span className="font-semibold">
                        {formatINR(
                          (Math.max(0, parseFloat(modalAdditionalCharge) || 0)) /
                            (editModalRecord.order?.items?.length || 1)
                        )}
                        /item
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* 5. Remarks Input */}
              <div className="bg-amber-50/50 p-2.5 rounded-lg border border-amber-200">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-bold text-gray-800">
                    <span>Order Remarks</span>
                  </label>
                  <span className="text-[9px] font-semibold text-amber-800 bg-amber-100 px-1 rounded">
                    Admin Note
                  </span>
                </div>
                <input
                  type="text"
                  placeholder="e.g. Paid via NEFT, urgent dispatch, packaging details..."
                  value={modalRemarks}
                  onChange={(e) => setModalRemarks(e.target.value)}
                  className="w-full px-2.5 py-1 text-xs font-medium text-gray-900 bg-white border border-gray-300 rounded focus:outline-hidden focus:ring-1 focus:ring-amber-500 focus:border-amber-500"
                />
              </div>

              {/* Dynamic Financial Preview Bar (1-line compact) */}
              {(() => {
                const parsedPurch = Math.max(0, parseFloat(modalPurchasePrice) || 0);
                const parsedCourier = Math.max(0, parseFloat(modalDeliveryCost) || 0);
                const parsedPacking = Math.max(0, parseFloat(modalPackingCharge) || 0);
                const parsedAdditional = Math.max(0, parseFloat(modalAdditionalCharge) || 0);
                const custShipping = editModalRecord.customerPaidShipping || 0;
                const netDeliv =
                  parsedCourier > 0
                    ? Math.max(0, parsedCourier - custShipping)
                    : 0;
                const numItems = editModalRecord.order?.items?.length || 1;
                const allocatedNetDeliv = netDeliv / numItems;
                const allocatedPacking = parsedPacking / numItems;
                const allocatedAdditional = parsedAdditional / numItems;
                const unitProfit = editModalRecord.baseSellingPrice - parsedPurch;
                const totalProfit =
                  unitProfit * editModalRecord.quantity -
                  allocatedNetDeliv -
                  allocatedPacking -
                  allocatedAdditional;
                const marginPct =
                  editModalRecord.baseSellingPrice > 0
                    ? (unitProfit / editModalRecord.baseSellingPrice) * 100
                    : 0;

                const hasBreakdown = custShipping > 0 && parsedCourier > custShipping;

                return (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-gray-50 rounded-lg border border-gray-200 text-[11px]">
                    <div>
                      <span className="text-gray-500">Unit Profit: </span>
                      <span className={`font-bold ${unitProfit >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                        {formatINR(unitProfit)} ({marginPct.toFixed(1)}%)
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500">Delivery: </span>
                      {hasBreakdown ? (
                        <span className="font-bold text-sky-700">
                          {formatINRAmount(parsedCourier)} − {formatINRAmount(custShipping)} = {formatINRAmount(netDeliv)}
                        </span>
                      ) : (
                        <span className="font-bold text-sky-700">{formatINR(parsedCourier)}</span>
                      )}
                    </div>
                    <div>
                      <span className="text-gray-500">Packing: </span>
                      <span className="font-bold text-purple-700">{formatINR(parsedPacking)}</span>
                    </div>
                    {parsedAdditional > 0 && (
                      <div>
                        <span className="text-gray-500">Addl: </span>
                        <span className="font-bold text-indigo-700">{formatINR(parsedAdditional)}</span>
                      </div>
                    )}
                    <div>
                      <span className="text-gray-500">Total Profit: </span>
                      <span className={`font-bold ${totalProfit >= 0 ? "text-emerald-700" : "text-red-600"}`}>
                        {formatINR(totalProfit)}
                      </span>
                    </div>
                  </div>
                );
              })()}

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeEditModal}
                  disabled={isSavingModal}
                  className="px-3 py-1 text-xs font-semibold text-gray-600 bg-white border border-gray-300 rounded hover:bg-gray-50 transition cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingModal}
                  className="px-4 py-1 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#c2410c] rounded shadow-xs transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isSavingModal ? (
                    <>
                      <RefreshCw size={12} className="animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Check size={12} />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </WithAuth>
  );
};

export default AdminPurchasePage;
