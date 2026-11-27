'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useSelector } from 'react-redux';
import { RootState } from '@/app/lib/redux/store';
import WithAuth from '@/lib/utils/withAuth';
import { formatPrice } from '@/lib/utils/productUtils';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Search,
  Building,
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Calculator,
  Save,
  CheckCircle,
  Truck,
  FileText,
  Percent,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface FormItem {
  id: string;
  productId?: string;
  name: string;
  sku?: string;
  hsnCode?: string;
  image?: string;
  quantity: number;
  unit: string;
  originalPrice: number;
  unitPrice: number;
  discountPercent: number; // Base Discount %
  extraDiscountPercent?: number; // Extra Item Discount % (used to increase discount percentage)
  discountAmount: number;
  gstRate: number;
}

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan',
  'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh',
  'Uttarakhand', 'West Bengal', 'Chandigarh', 'Jammu and Kashmir', 'Ladakh'
];

// Tax rate resolver matching the project's official Tax Invoice engine
const getTaxRateByCategory = (categoryOrHsn: string): number => {
  if (!categoryOrHsn) return 18;
  const category = categoryOrHsn.toLowerCase();
  if (
    category.includes('gold') ||
    category.includes('silver') ||
    category.includes('jewelry') ||
    category.includes('jewellery') ||
    categoryOrHsn === '7113' ||
    categoryOrHsn === '7114'
  ) {
    return 3;
  }
  if (
    category.includes('food') ||
    category.includes('medicine') ||
    category.includes('book') ||
    category.includes('newspaper')
  ) {
    return 5;
  }
  if (
    category.includes('luxury') ||
    category.includes('automobile') ||
    category.includes('tobacco') ||
    category.includes('aerated')
  ) {
    return 28;
  }
  return 18;
};

// Statutory Indian HSN resolver for industrial & B2B commodities
const resolveIndustrialHsn = (nameOrDesc = '', category = ''): string => {
  const str = `${nameOrDesc} ${category}`.toLowerCase();

  if (/weld.*electr|electrode|flux|solder|brazing/.test(str)) return '8311';
  if (/welding|mig|tig|inverter machine|arc weld|spot weld/.test(str)) return '8515';
  if (/drill|grinder|sander|saw|cutter|power tool|hand tool|wrench|spanner|plier|hammer|rotary/.test(str)) return '8467';
  if (/cable|wire|cord|conductor|copper wire|aluminum wire/.test(str)) return '8544';
  if (/safety shoe|work boot|boot|gum boot|footwear/.test(str)) return '6402';
  if (/helmet|hard hat|face shield/.test(str)) return '6506';
  if (/glove|hand glove|nitrile|latex glove/.test(str)) return '4015';
  if (/safety jacket|reflective vest|apron|coverall/.test(str)) return '6203';
  if (/valve|butterfly valve|ball valve|gate valve|check valve|solenoid/.test(str)) return '8481';
  if (/pump|submersible|centrifugal|water pump|slurry pump/.test(str)) return '8413';
  if (/motor|electric motor|generator|dynamo|alternator/.test(str)) return '8501';
  if (/bearing|ball bearing|roller bearing|taper bearing|pillow block/.test(str)) return '8482';
  if (/bolt|nut|screw|fastener|washer|rivet|anchor|stud/.test(str)) return '7318';
  if (/abrasive|cutting wheel|grinding disc|flap disc|sand paper/.test(str)) return '6804';
  if (/multimeter|clamp meter|caliper|micrometer|tester|gauge|measuring/.test(str)) return '9031';
  if (/mcb|switch|socket|relay|contactor|fuse|mccb|circuit breaker/.test(str)) return '8536';
  if (/solar|photovoltaic|pv module|solar panel/.test(str)) return '8541';
  if (/compressor|air compressor|blower|pneumatic/.test(str)) return '8414';
  if (/pipe|tube|hose|fitting|flange|elbow/.test(str)) return '7307';
  if (/paint|primer|coating|spray paint|thinner|enamel/.test(str)) return '3208';
  if (/lubricant|grease|engine oil|hydraulic oil|wd-40/.test(str)) return '2710';
  if (/adhesive|sealant|silicone|tape|fevicol|epoxy|loctite/.test(str)) return '3506';
  if (/light|led|lamp|luminaire|floodlight|torch/.test(str)) return '9405';
  if (/battery|ups|inverter|accumulator/.test(str)) return '8507';
  if (/computer|laptop|printer|scanner|keyboard/.test(str)) return '8471';
  if (/freight|transport|courier|shipping|delivery/.test(str)) return '996519';

  return '8467';
};

const POPULAR_HSN_CHIPS = [
  { code: '8467', label: 'Tools', gst: 18 },
  { code: '8515', label: 'Welding', gst: 18 },
  { code: '8311', label: 'Electrodes', gst: 18 },
  { code: '8544', label: 'Cables', gst: 18 },
  { code: '7318', label: 'Fasteners', gst: 18 },
  { code: '8413', label: 'Pumps', gst: 18 },
  { code: '8482', label: 'Bearings', gst: 18 },
  { code: '6402', label: 'Footwear', gst: 18 },
];

function CreateQuotationPage() {
  const router = useRouter();
  const token = useSelector((state: RootState) => state.auth.token);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || '/api/v1';

  const [saving, setSaving] = useState(false);

  // Customer Form State
  const [customer, setCustomer] = useState({
    name: '',
    phone: '',
    email: '',
    companyName: '',
    gstin: '',
    cin: '',
    billingAddress: '',
    billingCity: '',
    billingState: 'Uttar Pradesh',
    billingPincode: '',
    shippingAddress: '',
    shippingCity: '',
    shippingState: 'Uttar Pradesh',
    shippingPincode: '',
  });

  const [sameAsBilling, setSameAsBilling] = useState(true);

  // Commercial Terms
  const [validityDays, setValidityDays] = useState(7);
  const [orderDiscount, setOrderDiscount] = useState<number>(0);
  const [orderCouponCode, setOrderCouponCode] = useState('');
  const [shippingCost, setShippingCost] = useState<number>(0);
  const [paymentTerms, setPaymentTerms] = useState(
    '100% advance against Proforma / Quotation confirmation.'
  );
  const [deliveryTerms, setDeliveryTerms] = useState(
    'Ready stock: Dispatch within 2-3 business days.'
  );
  const [notes, setNotes] = useState('');
  const [showDiscountBreakdown, setShowDiscountBreakdown] = useState(true);

  // Items State
  const [items, setItems] = useState<FormItem[]>([
    {
      id: '1',
      name: '',
      sku: '',
      hsnCode: '',
      quantity: 1,
      unit: 'Pcs',
      originalPrice: 0,
      unitPrice: 0,
      discountPercent: 0,
      extraDiscountPercent: 0,
      discountAmount: 0,
      gstRate: 18,
    },
  ]);

  // Live Catalog Search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [activeItemIndexForSearch, setActiveItemIndexForSearch] = useState<number | null>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Seller State is Delhi (or UP based on invoiceCompany)
  const sellerState = 'Uttar Pradesh';

  const isIntrastate = useMemo(() => {
    const custState = (customer.shippingState || customer.billingState || '').trim().toLowerCase();
    return custState === sellerState.toLowerCase();
  }, [customer.shippingState, customer.billingState, sellerState]);

  const getAuthHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token && token !== 'cookie-session') {
      headers['Authorization'] = `Bearer ${token}`;
    }
    if (typeof document !== 'undefined') {
      const csrf = document.cookie
        .split('; ')
        .find((part) => part.startsWith('ig_csrf='))
        ?.split('=')
        .slice(1)
        .join('=');
      if (csrf) {
        headers['X-CSRF-Token'] = decodeURIComponent(csrf);
      }
    }
    return headers;
  };

  // Search products from catalog
  const handleProductSearch = (query: string, index: number) => {
    setActiveItemIndexForSearch(index);
    setSearchQuery(query);

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (!query.trim() || query.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`${apiUrl}/product?searchTerm=${encodeURIComponent(query)}&limit=10`);
        const json = await res.json();
        if (res.ok && json.data) {
          setSearchResults(Array.isArray(json.data) ? json.data : json.data.products || []);
        } else {
          setSearchResults([]);
        }
      } catch {
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 350);
  };

  // Select item from catalog results according to Tax Invoice requirements
  const selectCatalogProduct = (product: any, index: number) => {
    const listPrice = Number(product.price || product.basePrice || product.finalPrice || 0);
    const sellPrice = Number(product.finalPrice || product.discountPrice || product.price || listPrice);
    const resolvedHsn = (
      product.hsnCode ||
      product.hsn ||
      resolveIndustrialHsn(product.name || product.title, product.category)
    ).toString().trim();

    // Determine GST Rate matching Tax Invoice
    let resolvedGstRate = 18;
    if (typeof product.gstRate === 'number' && product.gstRate >= 0) {
      resolvedGstRate = product.gstRate;
    } else if (product.category || resolvedHsn) {
      resolvedGstRate = getTaxRateByCategory(product.category || resolvedHsn);
    }

    const calcDiscount = Math.max(0, listPrice - sellPrice);
    const calcDiscountPct =
      listPrice > 0 && calcDiscount > 0
        ? Number(((calcDiscount / listPrice) * 100).toFixed(1))
        : 0;

    const resolvedImage =
      product.thumbnail ||
      (Array.isArray(product.productImages) && product.productImages[0]) ||
      (Array.isArray(product.images) && product.images[0]) ||
      '';

    const resolvedUnit = product.packingStandard || product.unit || 'Pcs';

    setItems((prev) => {
      const copy = [...prev];
      copy[index] = {
        ...copy[index],
        productId: product._id,
        name: product.name || product.title || '',
        sku: product.sku || '',
        hsnCode: resolvedHsn,
        image: resolvedImage,
        unit: resolvedUnit,
        originalPrice: listPrice,
        unitPrice: sellPrice,
        discountPercent: calcDiscountPct,
        extraDiscountPercent: 0,
        discountAmount: calcDiscount,
        gstRate: resolvedGstRate,
      };
      return copy;
    });

    setActiveItemIndexForSearch(null);
    setSearchQuery('');
    setSearchResults([]);
  };

  // Add blank custom item
  const addBlankItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: String(Date.now()),
        name: '',
        sku: '',
        hsnCode: '',
        quantity: 1,
        unit: 'Pcs',
        originalPrice: 0,
        unitPrice: 0,
        discountPercent: 0,
        extraDiscountPercent: 0,
        discountAmount: 0,
        gstRate: 18,
      },
    ]);
  };

  // Remove item row
  const removeItem = (index: number) => {
    if (items.length <= 1) {
      toast.error('At least one item is required in the quotation');
      return;
    }
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  // Update Item field with live sync between List Price, Base Discount %, Extra Discount %, and Quoted Unit Rate
  const updateItemField = (index: number, field: keyof FormItem, val: any) => {
    setItems((prev) => {
      const copy = [...prev];
      const target = { ...copy[index], [field]: val };

      // Auto-resolve HSN code if empty when typing product name
      if (field === 'name' && typeof val === 'string' && val.trim().length >= 3) {
        if (!target.hsnCode) {
          target.hsnCode = resolveIndustrialHsn(val);
        }
      }

      // If updating Base Discount (%)
      if (field === 'discountPercent') {
        const basePct = Math.max(0, Math.min(100, Number(val) || 0));
        target.discountPercent = basePct;
        const totalPct = Math.min(100, basePct + (target.extraDiscountPercent || 0));
        const origPrice = target.originalPrice || target.unitPrice || 0;
        const disc = (origPrice * totalPct) / 100;
        target.discountAmount = Number(disc.toFixed(2));
        target.unitPrice = Number(Math.max(0, origPrice - disc).toFixed(2));
      }
      // If updating Extra Item Discount (%) - used specifically to increase discount percentage
      else if (field === 'extraDiscountPercent') {
        const extraPct = Math.max(0, Math.min(100, Number(val) || 0));
        target.extraDiscountPercent = extraPct;
        const totalPct = Math.min(100, (target.discountPercent || 0) + extraPct);
        const origPrice = target.originalPrice || target.unitPrice || 0;
        const disc = (origPrice * totalPct) / 100;
        target.discountAmount = Number(disc.toFixed(2));
        target.unitPrice = Number(Math.max(0, origPrice - disc).toFixed(2));
      }
      // If updating Website List Price (₹)
      else if (field === 'originalPrice') {
        const origPrice = Math.max(0, Number(val) || 0);
        target.originalPrice = origPrice;
        const totalPct = Math.min(100, (target.discountPercent || 0) + (target.extraDiscountPercent || 0));
        if (totalPct > 0) {
          const disc = (origPrice * totalPct) / 100;
          target.discountAmount = Number(disc.toFixed(2));
          target.unitPrice = Number(Math.max(0, origPrice - disc).toFixed(2));
        } else if (target.unitPrice === 0) {
          target.unitPrice = origPrice;
        }
      }
      // If directly updating Quoted Unit Rate (₹)
      else if (field === 'unitPrice') {
        const rate = Math.max(0, Number(val) || 0);
        target.unitPrice = rate;
        const origPrice = target.originalPrice || rate;
        if (origPrice > rate) {
          const diff = origPrice - rate;
          const totalPct = Number(((diff / origPrice) * 100).toFixed(1));
          const extraPct = target.extraDiscountPercent || 0;
          target.discountPercent = Math.max(0, Number((totalPct - extraPct).toFixed(1)));
          target.discountAmount = Number(diff.toFixed(2));
        } else {
          target.discountPercent = 0;
          target.extraDiscountPercent = 0;
          target.discountAmount = 0;
        }
      }
      // If updating Discount Amount (₹)
      else if (field === 'discountAmount') {
        const disc = Math.max(0, Number(val) || 0);
        target.discountAmount = disc;
        const origPrice = target.originalPrice || target.unitPrice || 0;
        if (origPrice > 0) {
          const totalPct = Number(((disc / origPrice) * 100).toFixed(1));
          const extraPct = target.extraDiscountPercent || 0;
          target.discountPercent = Math.max(0, Number((totalPct - extraPct).toFixed(1)));
          target.unitPrice = Number(Math.max(0, origPrice - disc).toFixed(2));
        }
      }

      copy[index] = target;
      return copy;
    });
  };

  // Calculated Totals
  const totals = useMemo(() => {
    let totalQty = 0;
    let grossTotal = 0;
    let originalTotal = 0;
    let itemDiscountsTotal = 0;
    let taxableTotal = 0;
    let cgstTotal = 0;
    let sgstTotal = 0;
    let igstTotal = 0;

    items.forEach((item) => {
      const qty = Number(item.quantity) || 1;
      const unitRate = Number(item.unitPrice) || 0;
      const origRate = Number(item.originalPrice) || unitRate;

      const gross = qty * origRate;
      const taxable = qty * unitRate;
      const disc = Math.max(0, gross - taxable);

      const taxRate = Number(item.gstRate) || 18;
      const tax = (taxable * taxRate) / 100;

      totalQty += qty;
      grossTotal += gross;
      originalTotal += gross;
      itemDiscountsTotal += disc;
      taxableTotal += taxable;

      if (isIntrastate) {
        cgstTotal += tax / 2;
        sgstTotal += tax / 2;
      } else {
        igstTotal += tax;
      }
    });

    // Add Freight tax (18% standard GST)
    const freight = Math.max(0, Number(shippingCost) || 0);
    const freightGst = freight > 0 ? freight * 0.18 : 0;
    if (freight > 0) {
      if (isIntrastate) {
        cgstTotal += freight * 0.09;
        sgstTotal += freight * 0.09;
      } else {
        igstTotal += freight * 0.18;
      }
    }

    const cleanOrderDisc = Math.max(0, Number(orderDiscount) || 0);
    const netTaxable = Math.max(0, taxableTotal - cleanOrderDisc);
    const totalTax = cgstTotal + sgstTotal + igstTotal;
    const grandTotal = Math.round(netTaxable + totalTax + freight);

    return {
      totalQty,
      grossTotal,
      originalTotal,
      productDiscountsTotal: itemDiscountsTotal,
      orderDiscount: cleanOrderDisc,
      itemDiscountsTotal: itemDiscountsTotal + cleanOrderDisc,
      taxableTotal: netTaxable,
      cgstTotal,
      sgstTotal,
      igstTotal,
      freight,
      freightGst,
      grandTotal,
    };
  }, [items, isIntrastate, shippingCost, orderDiscount]);

  // Form Submit
  const handleSubmit = async (targetStatus: 'draft' | 'sent') => {
    if (!customer.name.trim()) {
      toast.error('Customer / Contact name is required');
      return;
    }
    if (!customer.phone.trim()) {
      toast.error('Customer Phone / WhatsApp number is required');
      return;
    }
    if (items.some((it) => !it.name.trim())) {
      toast.error('Please enter product description for all items');
      return;
    }

    try {
      setSaving(true);

      const payload = {
        customer: {
          name: customer.name.trim(),
          phone: customer.phone.trim(),
          email: customer.email.trim(),
          companyName: customer.companyName.trim(),
          gstin: customer.gstin.trim(),
          cin: customer.cin.trim(),
          billingAddress: {
            address: customer.billingAddress.trim() || 'Address on record',
            city: customer.billingCity.trim() || 'Delhi',
            state: customer.billingState || 'Delhi',
            pincode: customer.billingPincode.trim() || '110001',
          },
          shippingAddress: sameAsBilling
            ? {
                address: customer.billingAddress.trim() || 'Address on record',
                city: customer.billingCity.trim() || 'Delhi',
                state: customer.billingState || 'Delhi',
                pincode: customer.billingPincode.trim() || '110001',
              }
            : {
                address:
                  customer.shippingAddress.trim() ||
                  customer.billingAddress.trim() ||
                  'Address on record',
                city:
                  customer.shippingCity.trim() ||
                  customer.billingCity.trim() ||
                  'Delhi',
                state:
                  customer.shippingState ||
                  customer.billingState ||
                  'Delhi',
                pincode:
                  customer.shippingPincode.trim() ||
                  customer.billingPincode.trim() ||
                  '110001',
              },
        },
        items: items.map((it) => ({
          productId: it.productId,
          name: it.name,
          sku: it.sku,
          hsnCode: it.hsnCode,
          image: it.image,
          quantity: it.quantity,
          unit: it.unit,
          originalPrice: it.originalPrice,
          unitPrice: it.unitPrice,
          discountPercent: it.discountPercent,
          extraDiscountPercent: it.extraDiscountPercent || 0,
          discountAmount: it.discountAmount,
          gstRate: it.gstRate,
        })),
        validityDays: Number(validityDays) || 7,
        orderDiscount: Number(orderDiscount) || 0,
        orderCouponCode: orderCouponCode.trim() || undefined,
        shippingCost: Number(shippingCost) || 0,
        paymentTerms,
        deliveryTerms,
        notes,
        showDiscountBreakdown,
        status: targetStatus,
      };

      const res = await fetch(`${apiUrl}/quotation`, {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(`Quotation ${json.data.quoteNumber} created successfully!`);
        router.push(`/dashboard/admin/quotations/${json.data._id}`);
      } else {
        toast.error(json.message || 'Failed to create quotation');
      }
    } catch (err: any) {
      toast.error(err.message || 'Error saving quotation');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50/60 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/admin/quotations"
            className="rounded-lg border border-gray-300 bg-white p-2 text-gray-600 hover:bg-gray-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">
              Create Customized Quotation
            </h1>
            <p className="text-xs text-gray-500">
              Build a custom quote with negotiated rates, GST calculations, and official format.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSubmit('draft')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" /> Save as Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSubmit('sent')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#F6550C] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#d94806] disabled:opacity-50"
          >
            <CheckCircle className="h-4 w-4" /> Save & Generate Quote
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main Content (Left 2 Columns) */}
        <div className="space-y-6 lg:col-span-2">
          {/* Step 1: Customer & Business Details */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2 border-b border-gray-100 pb-3">
              <Building className="h-5 w-5 text-[#F6550C]" />
              <h2 className="text-sm font-bold text-gray-900">
                1. Customer & Company Details
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-gray-700">
                  Contact Person Name <span className="text-red-500">*</span>
                </label>
                <div className="relative mt-1">
                  <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Abhi Dwivedi"
                    value={customer.name}
                    onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 py-1.5 pl-9 pr-3 text-xs focus:border-[#F6550C] focus:outline-none focus:ring-1 focus:ring-[#F6550C]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700">
                  Mobile / WhatsApp Number <span className="text-red-500">*</span>
                </label>
                <div className="relative mt-1">
                  <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="tel"
                    required
                    placeholder="+91 9818230418"
                    value={customer.phone}
                    onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 py-1.5 pl-9 pr-3 text-xs focus:border-[#F6550C] focus:outline-none focus:ring-1 focus:ring-[#F6550C]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700">
                  Email ID (Optional)
                </label>
                <div className="relative mt-1">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="email"
                    placeholder="info@optimaconnect.in"
                    value={customer.email}
                    onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 py-1.5 pl-9 pr-3 text-xs focus:border-[#F6550C] focus:outline-none focus:ring-1 focus:ring-[#F6550C]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700">
                  Company / Firm Name (Optional)
                </label>
                <input
                  type="text"
                  placeholder="OPTIMA CONNECT PVT. LTD"
                  value={customer.companyName}
                  onChange={(e) => setCustomer({ ...customer, companyName: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-xs focus:border-[#F6550C] focus:outline-none focus:ring-1 focus:ring-[#F6550C]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700">
                  CIN (Corporate Identity Number)
                </label>
                <input
                  type="text"
                  placeholder="U47912UP2023PTC193933"
                  value={customer.cin}
                  onChange={(e) =>
                    setCustomer({ ...customer, cin: e.target.value.toUpperCase() })
                  }
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-1.5 font-mono text-xs uppercase focus:border-[#F6550C] focus:outline-none focus:ring-1 focus:ring-[#F6550C]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700">
                  GSTIN (15 Digits — Optional for B2B)
                </label>
                <input
                  type="text"
                  maxLength={15}
                  placeholder="09AAECO2485N1ZU"
                  value={customer.gstin}
                  onChange={(e) =>
                    setCustomer({ ...customer, gstin: e.target.value.toUpperCase() })
                  }
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-1.5 font-mono text-xs uppercase focus:border-[#F6550C] focus:outline-none focus:ring-1 focus:ring-[#F6550C]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700">
                  Delivery / Billing State <span className="text-red-500">*</span>
                </label>
                <select
                  value={customer.billingState}
                  onChange={(e) =>
                    setCustomer({
                      ...customer,
                      billingState: e.target.value,
                      ...(sameAsBilling && { shippingState: e.target.value }),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-xs focus:border-[#F6550C] focus:outline-none focus:ring-1 focus:ring-[#F6550C]"
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st} {st.toLowerCase() === sellerState.toLowerCase() ? '(Intra-state)' : '(Inter-state)'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-gray-700">
                  Registered Address
                </label>
                <input
                  type="text"
                  placeholder="Plot no. 11, Kharsa No. 921, New Karhera Colony, Mohan Nagar, Ghaziabad, U.P - 201007"
                  value={customer.billingAddress}
                  onChange={(e) => setCustomer({ ...customer, billingAddress: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-xs focus:border-[#F6550C] focus:outline-none focus:ring-1 focus:ring-[#F6550C]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700">
                  City
                </label>
                <input
                  type="text"
                  placeholder="e.g. Ghaziabad"
                  value={customer.billingCity}
                  onChange={(e) => setCustomer({ ...customer, billingCity: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-xs focus:border-[#F6550C] focus:outline-none focus:ring-1 focus:ring-[#F6550C]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700">
                  Pincode
                </label>
                <input
                  type="text"
                  maxLength={6}
                  placeholder="e.g. 201007"
                  value={customer.billingPincode}
                  onChange={(e) => setCustomer({ ...customer, billingPincode: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-mono focus:border-[#F6550C] focus:outline-none focus:ring-1 focus:ring-[#F6550C]"
                />
              </div>
            </div>
          </div>

          {/* Step 2: Product Items Table */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2">
                <Calculator className="h-5 w-5 text-[#F6550C]" />
                <h2 className="text-sm font-bold text-gray-900">
                  2. Quotation Products & Pricing
                </h2>
              </div>
              <button
                type="button"
                onClick={addBlankItem}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#F6550C] bg-[#F6550C]/10 px-3 py-1 text-xs font-semibold text-[#F6550C] hover:bg-[#F6550C]/20"
              >
                <Plus className="h-3.5 w-3.5" /> + Add Custom Item
              </button>
            </div>

            <div className="space-y-4">
              {items.map((item, index) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-gray-200 bg-gray-50/50 p-4 transition-all"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#F6550C]/10 text-[10px] font-bold text-[#F6550C]">
                      {index + 1}
                    </span>

                    <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-12">
                      {/* Product Name & Search */}
                      <div className="relative sm:col-span-6">
                        <label className="block text-[11px] font-medium text-gray-600">
                          Product Title / Description
                        </label>
                        <div className="relative mt-1">
                          <input
                            type="text"
                            placeholder="Type product name or search website catalog..."
                            value={item.name}
                            onChange={(e) => {
                              updateItemField(index, 'name', e.target.value);
                              handleProductSearch(e.target.value, index);
                            }}
                            className="w-full rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#F6550C] focus:outline-none"
                          />
                        </div>

                        {/* Search Dropdown */}
                        {activeItemIndexForSearch === index && searchResults.length > 0 && (
                          <div className="absolute left-0 right-0 z-30 mt-1 max-h-60 overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow-xl">
                            {searchResults.map((prod) => {
                              const prodHsn = prod.hsnCode || prod.hsn || '';
                              const prodGst =
                                typeof prod.gstRate === 'number' && prod.gstRate >= 0
                                  ? prod.gstRate
                                  : getTaxRateByCategory(prod.category || prodHsn);

                              return (
                                <button
                                  key={prod._id}
                                  type="button"
                                  onClick={() => selectCatalogProduct(prod, index)}
                                  className="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-[#F6550C]/10 text-xs border-b border-gray-100 last:border-0"
                                >
                                  {prod.thumbnail || prod.productImages?.[0] || prod.images?.[0] ? (
                                    <img
                                      src={prod.thumbnail || prod.productImages?.[0] || prod.images?.[0]}
                                      alt=""
                                      className="h-9 w-9 rounded object-contain bg-gray-50 border border-gray-200"
                                    />
                                  ) : (
                                    <div className="h-9 w-9 rounded bg-gray-100 flex items-center justify-center text-[10px] text-gray-400">
                                      IMG
                                    </div>
                                  )}
                                  <div className="flex-1 truncate">
                                    <div className="font-semibold text-gray-900 truncate">
                                      {prod.name}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[10px]">
                                      <span className="font-mono text-gray-700 bg-gray-100 px-1 rounded">
                                        SKU: {prod.sku || 'N/A'}
                                      </span>
                                      <span className="font-mono text-gray-700 bg-gray-100 px-1 rounded">
                                        HSN: {prodHsn || 'N/A'}
                                      </span>
                                      <span className="text-emerald-700 bg-emerald-50 px-1 rounded font-medium">
                                        GST: {prodGst}%
                                      </span>
                                      <span className="text-gray-500">
                                        List: ₹{formatPrice(prod.price || prod.finalPrice)} | Selling: ₹{formatPrice(prod.finalPrice || prod.discountPrice || prod.price)}
                                      </span>
                                    </div>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* SKU / Code */}
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-gray-600">
                          SKU / Code
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. BS-AG600"
                          value={item.sku}
                          onChange={(e) => updateItemField(index, 'sku', e.target.value)}
                          className="mt-1 w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-xs font-mono"
                        />
                      </div>

                      {/* HSN Code with Auto-fill & Quick Selector */}
                      <div className="sm:col-span-2">
                        <div className="flex items-center justify-between">
                          <label className="block text-[11px] font-medium text-gray-600">
                            HSN Code *
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              const autoHsn = resolveIndustrialHsn(item.name);
                              updateItemField(index, 'hsnCode', autoHsn);
                              toast.success(`HSN auto-filled: ${autoHsn}`);
                            }}
                            className="text-[10px] text-[#F6550C] hover:underline font-semibold"
                            title="Auto detect HSN from product title"
                          >
                            Auto-fill
                          </button>
                        </div>
                        <input
                          type="text"
                          placeholder="e.g. 8467"
                          value={item.hsnCode}
                          onChange={(e) => updateItemField(index, 'hsnCode', e.target.value)}
                          className="mt-1 w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-xs font-mono font-bold text-gray-900 focus:border-[#F6550C]"
                        />
                        <div className="mt-1 flex flex-wrap gap-1">
                          {POPULAR_HSN_CHIPS.slice(0, 3).map((chip) => (
                            <button
                              key={chip.code}
                              type="button"
                              onClick={() => {
                                updateItemField(index, 'hsnCode', chip.code);
                                updateItemField(index, 'gstRate', chip.gst);
                              }}
                              className="rounded bg-gray-100 hover:bg-[#F6550C]/10 hover:text-[#F6550C] px-1 py-0.5 text-[9px] font-mono text-gray-600 transition-colors"
                              title={`${chip.label} (${chip.gst}% GST)`}
                            >
                              {chip.code}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Quantity & Unit */}
                      <div className="flex gap-1 sm:col-span-2">
                        <div className="w-16">
                          <label className="block text-[11px] font-medium text-gray-600">
                            Qty
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) =>
                              updateItemField(index, 'quantity', Math.max(1, Number(e.target.value)))
                            }
                            className="mt-1 w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-center text-xs"
                          />
                        </div>
                        <div className="flex-1">
                          <label className="block text-[11px] font-medium text-gray-600">
                            Unit
                          </label>
                          <select
                            value={item.unit}
                            onChange={(e) => updateItemField(index, 'unit', e.target.value)}
                            className="mt-1 w-full rounded-md border border-gray-300 bg-white px-1 py-1.5 text-xs"
                          >
                            <option value="Pcs">Pcs</option>
                            <option value="Sets">Sets</option>
                            <option value="Box">Box</option>
                            <option value="Mtr">Mtr</option>
                            <option value="Kg">Kg</option>
                            <option value="Pkt">Pkt</option>
                          </select>
                        </div>
                      </div>

                      {/* GST % */}
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-gray-600">
                          GST %
                        </label>
                        <select
                          value={item.gstRate}
                          onChange={(e) =>
                            updateItemField(index, 'gstRate', Number(e.target.value))
                          }
                          className="mt-1 w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-xs"
                        >
                          <option value="0">0% (Exempt)</option>
                          <option value="3">3% (Jewellery)</option>
                          <option value="5">5%</option>
                          <option value="12">12%</option>
                          <option value="18">18% (Standard)</option>
                          <option value="28">28%</option>
                        </select>
                      </div>

                      {/* Pricing Row: List Price, Base Discount %, Extra Discount %, Total Discount, Quoted Unit Rate, Line Total */}
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-gray-600">
                          List Price (₹)
                        </label>
                        <input
                          type="number"
                          placeholder="MRP"
                          value={item.originalPrice || ''}
                          onChange={(e) =>
                            updateItemField(index, 'originalPrice', Number(e.target.value))
                          }
                          className="mt-1 w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-xs text-gray-700"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-gray-600">
                          Discount (%)
                        </label>
                        <input
                          type="number"
                          placeholder="Base %"
                          value={item.discountPercent || ''}
                          onChange={(e) =>
                            updateItemField(index, 'discountPercent', Number(e.target.value))
                          }
                          className="mt-1 w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-xs"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-[#d94806]">
                          + Extra Discount (%)
                        </label>
                        <input
                          type="number"
                          placeholder="Extra %"
                          value={item.extraDiscountPercent || ''}
                          onChange={(e) =>
                            updateItemField(index, 'extraDiscountPercent', Number(e.target.value))
                          }
                          className="mt-1 w-full rounded-md border border-orange-300 bg-orange-50/60 px-2 py-1.5 text-xs font-semibold text-[#d94806] focus:border-[#F6550C]"
                          title="Extra Item Discount (%) increases the discount percentage on top of base discount"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-gray-600">
                          Total Discount
                        </label>
                        <div className="mt-1 flex h-[34px] items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 text-xs font-semibold text-emerald-700">
                          {((item.discountPercent || 0) + (item.extraDiscountPercent || 0)) > 0 ? (
                            <span>
                              {((item.discountPercent || 0) + (item.extraDiscountPercent || 0)).toFixed(1)}% (-₹{formatPrice(item.discountAmount || 0)})
                            </span>
                          ) : (
                            <span className="text-gray-400 font-normal">0% (₹0.00)</span>
                          )}
                        </div>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-bold text-[#F6550C]">
                          Quoted Unit Rate (₹) *
                        </label>
                        <input
                          type="number"
                          placeholder="Net rate"
                          value={item.unitPrice || ''}
                          onChange={(e) =>
                            updateItemField(index, 'unitPrice', Number(e.target.value))
                          }
                          className="mt-1 w-full rounded-md border-2 border-[#F6550C] bg-white px-2 py-1.5 text-xs font-bold text-gray-900 focus:border-[#F6550C]"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-gray-600">
                          Line Total (Incl. GST)
                        </label>
                        <div className="mt-1 flex h-[34px] items-center text-xs font-bold text-gray-900">
                          ₹{formatPrice(
                            (Number(item.quantity) || 1) *
                            (Number(item.unitPrice) || 0) *
                            (1 + (Number(item.gstRate) || 18) / 100)
                          )}
                        </div>
                      </div>

                      {/* Tax Invoice Real-Time Calculation Preview */}
                      {(() => {
                        const qty = Number(item.quantity) || 1;
                        const unitRate = Number(item.unitPrice) || 0;
                        const origRate = Number(item.originalPrice) || unitRate;
                        const basePct = Number(item.discountPercent) || 0;
                        const extraPct = Number(item.extraDiscountPercent) || 0;
                        const totalPct = basePct + extraPct;
                        const gross = qty * origRate;
                        const taxable = qty * unitRate;
                        const totalLineDisc = Math.max(0, gross - taxable);
                        const taxAmt = (taxable * (Number(item.gstRate) || 18)) / 100;
                        const cgst = isIntrastate ? taxAmt / 2 : 0;
                        const sgst = isIntrastate ? taxAmt / 2 : 0;
                        const igst = !isIntrastate ? taxAmt : 0;
                        const itemTotal = Math.round(taxable + taxAmt);

                        return (
                          <div className="sm:col-span-12 mt-2 flex flex-wrap items-center justify-between gap-2 rounded-md border border-gray-200 bg-white px-3 py-2 text-[11px] shadow-xs">
                            <div className="flex flex-wrap items-center gap-2.5 text-gray-600">
                              <span className="font-semibold text-gray-800 flex items-center gap-1">
                                <FileText className="h-3 w-3 text-[#F6550C]" /> Tax Invoice Breakdown:
                              </span>
                              <span>Gross: <strong>₹{formatPrice(gross)}</strong></span>
                              <span className="text-gray-300">|</span>
                              <span>
                                Discounts: <strong className="text-emerald-600">-₹{formatPrice(totalLineDisc)}</strong>
                                {totalPct > 0 && (
                                  <span className="ml-1 text-[10px] text-gray-500 font-medium">
                                    ({basePct > 0 ? `${basePct}% base` : ''}
                                    {basePct > 0 && extraPct > 0 ? ' + ' : ''}
                                    {extraPct > 0 ? `${extraPct}% extra` : ''})
                                  </span>
                                )}
                              </span>
                              <span className="text-gray-300">|</span>
                              <span>Taxable: <strong>₹{formatPrice(taxable)}</strong></span>
                              <span className="text-gray-300">|</span>
                              <span className="text-indigo-700 font-medium">
                                {isIntrastate
                                  ? `CGST (${item.gstRate / 2}%): ₹${formatPrice(cgst)} + SGST (${item.gstRate / 2}%): ₹${formatPrice(sgst)}`
                                  : `IGST (${item.gstRate}%): ₹${formatPrice(igst)}`}
                              </span>
                            </div>
                            <div className="font-bold text-gray-900">
                              Total: <span className="text-[#F6550C]">₹{formatPrice(itemTotal)}</span>
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      className="mt-2 text-gray-400 hover:text-red-600"
                      title="Remove Row"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Step 3: Terms & Notes */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-sm font-bold text-gray-900">
              3. Commercial Terms & Validity
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-gray-700">
                  Quotation Validity
                </label>
                <select
                  value={validityDays}
                  onChange={(e) => setValidityDays(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-xs"
                >
                  <option value={7}>7 Days from Today</option>
                  <option value={15}>15 Days from Today</option>
                  <option value={30}>30 Days from Today</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700">
                  Payment Terms
                </label>
                <input
                  type="text"
                  value={paymentTerms}
                  onChange={(e) => setPaymentTerms(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-xs"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-gray-700">
                  Delivery / Dispatch Lead Time
                </label>
                <input
                  type="text"
                  value={deliveryTerms}
                  onChange={(e) => setDeliveryTerms(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-xs"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-gray-700">
                  Internal Remarks / Notes (Customer visible on quote)
                </label>
                <textarea
                  rows={2}
                  placeholder="Special instructions, warranty details or custom specifications..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-xs"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Floating Summary Sidebar (Right Column) */}
        <div className="space-y-6">
          <div className="sticky top-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-sm font-bold text-gray-900 border-b pb-2">
              Quotation Summary
            </h2>

            {/* Commercial Adjustments */}
            <div className="mb-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700">
                  Freight / Door Delivery Cost (₹)
                </label>
                <div className="relative mt-1">
                  <Truck className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                  <input
                    type="number"
                    min="0"
                    placeholder="0 (Free Delivery)"
                    value={shippingCost === 0 ? '' : shippingCost}
                    onChange={(e) => setShippingCost(Number(e.target.value) || 0)}
                    className="w-full rounded-lg border border-gray-300 py-1.5 pl-8 pr-2 text-xs focus:border-[#F6550C]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-gray-700">
                    Special Order Discount / Coupon (₹)
                  </label>
                  {orderCouponCode && (
                    <span className="text-[10px] text-gray-500 font-mono">
                      {orderCouponCode}
                    </span>
                  )}
                </div>
                <div className="relative mt-1">
                  <Percent className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 2000"
                    value={orderDiscount === 0 ? '' : orderDiscount}
                    onChange={(e) => setOrderDiscount(Number(e.target.value) || 0)}
                    className="w-full rounded-lg border border-gray-300 py-1.5 pl-8 pr-2 text-xs focus:border-[#F6550C]"
                  />
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={showDiscountBreakdown}
                    onChange={(e) => setShowDiscountBreakdown(e.target.checked)}
                    className="rounded border-gray-300 text-[#F6550C] focus:ring-[#F6550C]"
                  />
                  <span>Show original price & discounts on PDF quote</span>
                </label>
              </div>
            </div>

            {/* Breakdown List */}
            <div className="space-y-2 border-t border-gray-100 pt-3 text-xs">
              <div className="flex justify-between text-gray-600">
                <span>Original Gross Value ({totals.totalQty} items)</span>
                <span>₹{formatPrice(totals.originalTotal || totals.grossTotal)}</span>
              </div>

              {totals.productDiscountsTotal > 0 && (
                <div className="flex justify-between font-medium text-emerald-600">
                  <span>Product Item Discounts</span>
                  <span>-₹{formatPrice(totals.productDiscountsTotal)}</span>
                </div>
              )}

              {/* Special Order Discount / Coupon Row - EXPLICITLY DISPLAYED */}
              {totals.orderDiscount > 0 && (
                <div className="flex items-center justify-between font-semibold text-emerald-700 bg-emerald-50 px-2 py-1 rounded border border-emerald-200">
                  <span className="flex items-center gap-1.5">
                    <Percent className="h-3 w-3 text-emerald-600" />
                    Special Order Discount / Coupon
                  </span>
                  <span>-₹{formatPrice(totals.orderDiscount)}</span>
                </div>
              )}

              <div className="flex justify-between font-semibold text-gray-800 pt-1 border-t">
                <span>Taxable Amount</span>
                <span>₹{formatPrice(totals.taxableTotal)}</span>
              </div>

              {/* Freight / Door Delivery Cost Row - EXPLICITLY DISPLAYED */}
              <div className="flex items-center justify-between text-gray-700 py-0.5">
                <span className="flex items-center gap-1.5 font-medium">
                  <Truck className="h-3.5 w-3.5 text-gray-500" /> Freight / Door Delivery:
                </span>
                <span>
                  {totals.freight === 0 ? (
                    <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      0 (Free Delivery)
                    </span>
                  ) : (
                    <span className="font-semibold text-gray-900">
                      ₹{formatPrice(totals.freight)}
                      <span className="text-[10px] font-normal text-gray-500 ml-1">
                        (+18% GST: ₹{formatPrice(totals.freightGst)})
                      </span>
                    </span>
                  )}
                </span>
              </div>

              {isIntrastate ? (
                <>
                  <div className="flex justify-between text-gray-600">
                    <span>Central GST (CGST)</span>
                    <span>₹{formatPrice(totals.cgstTotal)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>State GST (SGST)</span>
                    <span>₹{formatPrice(totals.sgstTotal)}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between text-gray-600">
                  <span>Integrated GST (IGST)</span>
                  <span>₹{formatPrice(totals.igstTotal)}</span>
                </div>
              )}

              <div className="flex items-center justify-between border-t-2 border-gray-900 pt-3 text-sm font-bold text-gray-900">
                <span>Grand Total (Incl. GST)</span>
                <span className="text-base text-[#F6550C]">
                  ₹{formatPrice(totals.grandTotal)}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-6 flex flex-col gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSubmit('sent')}
                className="w-full rounded-lg bg-[#F6550C] py-2.5 text-center text-xs font-bold text-white shadow-md hover:bg-[#d94806] disabled:opacity-50"
              >
                {saving ? 'Creating Quotation...' : 'Finalize & Generate Quotation'}
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => handleSubmit('draft')}
                className="w-full rounded-lg border border-gray-300 bg-white py-2 text-center text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Save as Draft
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProtectedCreateQuotationPage() {
  return (
    <WithAuth requiredRoles={["admin"]}>
      <CreateQuotationPage />
    </WithAuth>
  );
}
