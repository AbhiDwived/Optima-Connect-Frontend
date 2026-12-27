'use client';

import React, { useState, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useSelector } from 'react-redux';
import { RootState } from '@/app/lib/redux/store';
import WithAuth from '@/lib/utils/withAuth';
import { formatPrice } from '@/lib/utils/productUtils';
import {
  ArrowLeft,
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Search,
  Percent,
  Tag,
  Layers,
  Save,
  Trash2,
  Download,
  Sparkles,
  Plus,
} from 'lucide-react';
import toast from 'react-hot-toast';

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan',
  'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh',
  'Uttarakhand', 'West Bengal', 'Chandigarh', 'Jammu and Kashmir', 'Ladakh',
];

interface MatchedProductSummary {
  _id: string;
  name: string;
  sku?: string;
  modelNumber?: string;
  brand?: string;
  category?: string;
  subcategory?: string;
  hsnCode?: string;
  image?: string;
  unit: string;
  originalPrice: number;
  unitPrice: number;
  discountPercent: number;
  gstRate: number;
}

interface ParsedMatchRow {
  rowIndex: number;
  rawName: string;
  rawModelNo: string;
  rawBrand: string;
  quantity: number;
  unit: string;
  rawText: string;
  matchStatus: 'exact' | 'suggested' | 'unmatched' | 'manual';
  confidence: number;
  confirmed?: boolean;
  matchedProduct: MatchedProductSummary | null;
  alternatives: MatchedProductSummary[];
}

interface BulkQuoteItem {
  id: string;
  productId?: string;
  name: string;
  sku?: string;
  modelNumber?: string;
  brand?: string;
  category?: string;
  subcategory?: string;
  hsnCode?: string;
  image?: string;
  quantity: number;
  unit: string;
  originalPrice: number;
  unitPrice: number;
  discountPercent: number;
  extraDiscountPercent: number;
  brandExtraDiscountPercent: number;
  categoryExtraDiscountPercent: number;
  gstRate: number;
  matchStatus: 'exact' | 'suggested' | 'unmatched' | 'manual';
  rawInputText?: string;
}

function CreateBulkQuotationPage() {
  const router = useRouter();
  const token = useSelector((state: RootState) => state.auth.token);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || '/api/v1';

  const [step, setStep] = useState<'upload' | 'review' | 'builder'>('upload');
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [sourceFileName, setSourceFileName] = useState('');
  const [sourceFileType, setSourceFileType] = useState<'excel' | 'csv' | 'pdf' | 'manual'>('excel');
  const [pasteText, setPasteText] = useState('');

  const [matchedRows, setMatchedRows] = useState<ParsedMatchRow[]>([]);
  const [activeSwapIdx, setActiveSwapIdx] = useState<number | null>(null);
  const [swapSearchQuery, setSwapSearchQuery] = useState('');
  const [swapResults, setSwapResults] = useState<any[]>([]);
  const swapTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Builder state
  const [items, setItems] = useState<BulkQuoteItem[]>([]);
  const [brandDiscounts, setBrandDiscounts] = useState<Record<string, number>>({});
  const [categoryDiscounts, setCategoryDiscounts] = useState<Record<string, number>>({});

  // Customer & Commercial Terms
  const [customer, setCustomer] = useState({
    name: '',
    phone: '',
    email: '',
    companyName: '',
    gstin: '',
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
  const [validityDays, setValidityDays] = useState(7);
  const [orderDiscount, setOrderDiscount] = useState(0);
  const [shippingCost, setShippingCost] = useState(0);
  const [paymentTerms, setPaymentTerms] = useState(
    '100% advance against Proforma / Quotation confirmation.'
  );
  const [deliveryTerms, setDeliveryTerms] = useState(
    'Ready stock: Dispatch within 2-3 business days.'
  );
  const [notes, setNotes] = useState('');

  const sellerState = 'Uttar Pradesh';

  const getAuthHeaders = (isJson = true): Record<string, string> => {
    const headers: Record<string, string> = {};
    if (isJson) headers['Content-Type'] = 'application/json';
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
      if (csrf) headers['X-CSRF-Token'] = decodeURIComponent(csrf);
    }
    return headers;
  };

  const handleDownloadSampleCsv = () => {
    const csvContent =
      'Product Name,Model No,Brand,Quantity,Unit\n' +
      'Bosch Impact Drill 600W,GSB 600,Bosch,5,Pcs\n' +
      'Fluke Digital Multimeter,117,Fluke,2,Pcs\n' +
      'Safety Shoes Steel Toe,SS-42,Karam,20,Pairs\n';
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'IndustryGuru_Bulk_Quotation_Sample.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setParsing(true);
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch(`${apiUrl}/bulk-quotation/parse-file`, {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(false),
        body: formData,
      });

      const json = await res.json();
      if (res.ok && json.success && json.data) {
        setSourceFileName(json.data.sourceFileName || file.name);
        setSourceFileType(json.data.sourceFileType || 'excel');
        setMatchedRows(
          (json.data.rows || []).map((r: ParsedMatchRow) => ({
            ...r,
            confirmed: r.matchStatus === 'exact',
          }))
        );
        if ((json.data.rows || []).length === 0) {
          toast.error('No product rows could be extracted from this file. Try CSV/Excel or Paste Text.');
        } else {
          toast.success(
            `Parsed ${json.data.summary.totalRows} rows (${json.data.summary.exactCount} exact, ${json.data.summary.suggestedCount} suggested)`
          );
          setStep('review');
        }
      } else {
        toast.error(json.message || 'Failed to parse file');
      }
    } catch (err: any) {
      toast.error(err.message || 'Error uploading file');
    } finally {
      setParsing(false);
    }
  };

  const handlePasteMatch = async () => {
    const lines = pasteText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      toast.error('Please paste at least one product line');
      return;
    }

    const rows = lines.map((line) => {
      const parts = line.split(/\t|,|\|/).map((p) => p.trim());
      return {
        rawName: parts[0] || '',
        rawModelNo: parts[1] || '',
        quantity: Number(parts[2]) || 1,
        rawBrand: parts[3] || '',
        unit: parts[4] || 'Pcs',
      };
    });

    try {
      setParsing(true);
      const res = await fetch(`${apiUrl}/bulk-quotation/match-rows`, {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(true),
        body: JSON.stringify({ rows }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setSourceFileName('Pasted List');
        setSourceFileType('manual');
        setMatchedRows(
          (json.data.rows || []).map((r: ParsedMatchRow) => ({
            ...r,
            confirmed: r.matchStatus === 'exact',
          }))
        );
        toast.success(`Matched ${json.data.rows?.length || 0} rows`);
        setStep('review');
      } else {
        toast.error(json.message || 'Failed to match rows');
      }
    } catch {
      toast.error('Error matching pasted rows');
    } finally {
      setParsing(false);
    }
  };

  const handleSwapSearch = (query: string, idx: number) => {
    setActiveSwapIdx(idx);
    setSwapSearchQuery(query);
    if (swapTimeoutRef.current) clearTimeout(swapTimeoutRef.current);
    if (!query || query.trim().length < 2) {
      setSwapResults([]);
      return;
    }
    swapTimeoutRef.current = setTimeout(async () => {
      try {
        const res = await fetch(
          `${apiUrl}/product?searchTerm=${encodeURIComponent(query)}&limit=8`,
          { credentials: "include" }
        );
        const json = await res.json();
        const list = (Array.isArray(json.data) ? json.data : json.data?.products || []).filter(
          (p: any) =>
            p.status === 'active' &&
            !p.isDeleted &&
            (p.trackInventory === false || Number(p.stockQuantity) > 0)
        );
        setSwapResults(list);
      } catch {
        setSwapResults([]);
      }
    }, 300);
  };

  const applyCatalogSwap = (rowIndex: number, product: any) => {
    const listPrice = Number(product.price || product.basePrice || product.finalPrice || 0);
    const sellPrice = Number(
      product.finalPrice || product.discountPrice || product.price || listPrice
    );
    const discountPct =
      listPrice > 0 && listPrice > sellPrice
        ? Number((((listPrice - sellPrice) / listPrice) * 100).toFixed(1))
        : 0;

    const summary: MatchedProductSummary = {
      _id: product._id,
      name: product.name || '',
      sku: product.sku || '',
      modelNumber: product.sku || '',
      brand: product.brand || '',
      category: product.category || '',
      subcategory: product.subcategory || '',
      hsnCode: product.hsnCode || '8467',
      image:
        product.thumbnail ||
        (Array.isArray(product.productImages) && product.productImages[0]) ||
        '',
      unit: product.packingStandard || 'Pcs',
      originalPrice: listPrice,
      unitPrice: sellPrice,
      discountPercent: discountPct,
      gstRate: typeof product.gstRate === 'number' ? product.gstRate : 18,
    };

    setMatchedRows((prev) =>
      prev.map((r, i) =>
        i === rowIndex
          ? { ...r, matchStatus: 'manual', confirmed: true, matchedProduct: summary }
          : r
      )
    );
    setActiveSwapIdx(null);
    setSwapSearchQuery('');
    setSwapResults([]);
  };

  const loadMatchedIntoBuilder = () => {
    const confirmedRows = matchedRows.filter(
      (r) => r.confirmed && r.matchedProduct && r.matchStatus !== 'unmatched'
    );

    if (confirmedRows.length === 0) {
      toast.error('Please confirm at least one available product to include in the quotation');
      return;
    }

    const loaded: BulkQuoteItem[] = confirmedRows.map((r, idx) => {
      const p = r.matchedProduct!;
      return {
        id: `${idx}-${Date.now()}`,
        productId: p._id,
        name: p.name,
        sku: p.sku,
        modelNumber: p.modelNumber || r.rawModelNo,
        brand: p.brand || r.rawBrand || 'Unbranded',
        category: p.category || 'General',
        subcategory: p.subcategory || '',
        hsnCode: p.hsnCode || '8467',
        image: p.image || '',
        quantity: r.quantity || 1,
        unit: r.unit || p.unit || 'Pcs',
        originalPrice: p.originalPrice,
        unitPrice: p.unitPrice,
        discountPercent: p.discountPercent,
        extraDiscountPercent: 0,
        brandExtraDiscountPercent: 0,
        categoryExtraDiscountPercent: 0,
        gstRate: p.gstRate ?? 18,
        matchStatus: r.matchStatus,
        rawInputText: r.rawText,
      };
    });

    const skippedCount = matchedRows.length - confirmedRows.length;
    if (skippedCount > 0) {
      toast.success(
        `Loaded ${confirmedRows.length} confirmed items (${skippedCount} unavailable/unconfirmed items excluded)`
      );
    }

    setItems(loaded);
    setStep('builder');
  };

  // Unique Brands & Categories in loaded items
  const uniqueBrands = useMemo(() => {
    const map = new Map<string, number>();
    items.forEach((it) => {
      const b = (it.brand || 'Unbranded').trim();
      map.set(b, (map.get(b) || 0) + 1);
    });
    return Array.from(map.entries()).map(([brand, count]) => ({ brand, count }));
  }, [items]);

  const uniqueCategories = useMemo(() => {
    const map = new Map<string, number>();
    items.forEach((it) => {
      const c = (it.category || 'General').trim();
      map.set(c, (map.get(c) || 0) + 1);
    });
    return Array.from(map.entries()).map(([category, count]) => ({ category, count }));
  }, [items]);

  // Apply Brand & Category Extra Discounts live
  const applyExtraDiscountFilters = (
    nextBrandMap: Record<string, number>,
    nextCatMap: Record<string, number>
  ) => {
    setItems((prev) =>
      prev.map((it) => {
        const bKey = (it.brand || 'Unbranded').trim();
        const cKey = (it.category || 'General').trim();
        return {
          ...it,
          brandExtraDiscountPercent: Math.max(0, Number(nextBrandMap[bKey]) || 0),
          categoryExtraDiscountPercent: Math.max(0, Number(nextCatMap[cKey]) || 0),
        };
      })
    );
  };

  const handleBrandDiscountChange = (brand: string, val: number) => {
    const next = { ...brandDiscounts, [brand]: Math.max(0, Math.min(100, val || 0)) };
    setBrandDiscounts(next);
    applyExtraDiscountFilters(next, categoryDiscounts);
  };

  const handleCategoryDiscountChange = (category: string, val: number) => {
    const next = {
      ...categoryDiscounts,
      [category]: Math.max(0, Math.min(100, val || 0)),
    };
    setCategoryDiscounts(next);
    applyExtraDiscountFilters(brandDiscounts, next);
  };

  const isIntrastate = useMemo(() => {
    const st = (sameAsBilling ? customer.billingState : customer.shippingState)
      .trim()
      .toLowerCase();
    return st === sellerState.toLowerCase();
  }, [sameAsBilling, customer.billingState, customer.shippingState]);

  const totals = useMemo(() => {
    let totalOriginal = 0;
    let totalTaxable = 0;
    let totalTax = 0;

    const computedRows = items.map((it) => {
      const qty = Math.max(1, Number(it.quantity) || 1);
      const mrp = Math.max(0, Number(it.originalPrice) || Number(it.unitPrice) || 0);
      const totalDiscPct = Math.min(
        100,
        (Number(it.discountPercent) || 0) +
          (Number(it.extraDiscountPercent) || 0) +
          (Number(it.brandExtraDiscountPercent) || 0) +
          (Number(it.categoryExtraDiscountPercent) || 0)
      );
      const netUnitPrice =
        mrp > 0 ? Number((mrp * (1 - totalDiscPct / 100)).toFixed(2)) : it.unitPrice;
      const lineTaxable = Number((netUnitPrice * qty).toFixed(2));
      const lineTax = Number(((lineTaxable * (it.gstRate ?? 18)) / 100).toFixed(2));

      totalOriginal += mrp * qty;
      totalTaxable += lineTaxable;
      totalTax += lineTax;

      return {
        ...it,
        totalDiscPct,
        netUnitPrice,
        lineTaxable,
        lineTotal: lineTaxable + lineTax,
      };
    });

    const netAfterOrderDisc = Math.max(0, totalTaxable - (Number(orderDiscount) || 0));
    const shippingTax = (Number(shippingCost) || 0) * 0.18;
    const grandTotal = Math.round(
      netAfterOrderDisc + (Number(shippingCost) || 0) + totalTax + shippingTax
    );

    return {
      computedRows,
      totalOriginal,
      totalProductDiscount: Math.max(0, totalOriginal - totalTaxable),
      totalTaxable: netAfterOrderDisc,
      totalTax: totalTax + shippingTax,
      grandTotal,
    };
  }, [items, orderDiscount, shippingCost]);

  const handleSaveBulkQuotation = async () => {
    if (!customer.name.trim() || !customer.phone.trim()) {
      toast.error('Customer Name and Phone are required');
      return;
    }
    if (items.length === 0) {
      toast.error('Add at least one item');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        sourceFileName,
        sourceFileType,
        validityDays,
        sellerState,
        orderDiscount,
        shippingCost,
        paymentTerms,
        deliveryTerms,
        notes,
        showDiscountBreakdown: true,
        discountRules: {
          brandDiscounts: Object.entries(brandDiscounts)
            .filter(([, v]) => v > 0)
            .map(([brand, extraDiscountPercent]) => ({ brand, extraDiscountPercent })),
          categoryDiscounts: Object.entries(categoryDiscounts)
            .filter(([, v]) => v > 0)
            .map(([category, extraDiscountPercent]) => ({
              category,
              extraDiscountPercent,
            })),
        },
        customer: {
          name: customer.name,
          phone: customer.phone,
          email: customer.email,
          companyName: customer.companyName,
          gstin: customer.gstin,
          billingAddress: {
            address: customer.billingAddress,
            city: customer.billingCity,
            state: customer.billingState,
            pincode: customer.billingPincode,
          },
          shippingAddress: sameAsBilling
            ? {
                address: customer.billingAddress,
                city: customer.billingCity,
                state: customer.billingState,
                pincode: customer.billingPincode,
              }
            : {
                address: customer.shippingAddress,
                city: customer.shippingCity,
                state: customer.shippingState,
                pincode: customer.shippingPincode,
              },
        },
        items: items.map((it) => ({
          productId: it.productId,
          name: it.name,
          sku: it.sku,
          modelNumber: it.modelNumber,
          brand: it.brand,
          category: it.category,
          subcategory: it.subcategory,
          hsnCode: it.hsnCode,
          image: it.image,
          quantity: it.quantity,
          unit: it.unit,
          originalPrice: it.originalPrice,
          unitPrice: it.unitPrice,
          discountPercent: it.discountPercent,
          extraDiscountPercent: it.extraDiscountPercent,
          brandExtraDiscountPercent: it.brandExtraDiscountPercent,
          categoryExtraDiscountPercent: it.categoryExtraDiscountPercent,
          gstRate: it.gstRate,
          matchStatus: it.matchStatus,
          rawInputText: it.rawInputText,
        })),
      };

      const res = await fetch(`${apiUrl}/bulk-quotation`, {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(true),
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(`Bulk Quotation ${json.data.bulkQuoteNumber} saved!`);
        router.push(`/dashboard/admin/bulk-quotations/${json.data._id}`);
      } else {
        toast.error(json.message || 'Failed to save bulk quotation');
      }
    } catch {
      toast.error('Error saving bulk quotation');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/70 p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/admin/bulk-quotations"
            className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-6 h-6 text-indigo-600" />
              Create Bulk Quotation
            </h1>
            <p className="text-xs text-slate-500">
              Step {step === 'upload' ? '1 of 3: Upload Excel/PDF' : step === 'review' ? '2 of 3: Verify Model Matches' : '3 of 3: Brand/Category Discounts & Save'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {(['upload', 'review', 'builder'] as const).map((s, idx) => (
            <button
              key={s}
              disabled={s !== 'upload' && matchedRows.length === 0 && items.length === 0}
              onClick={() => setStep(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition ${
                step === s
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 disabled:opacity-40'
              }`}
            >
              {idx + 1}. {s}
            </button>
          ))}
        </div>
      </div>

      {/* STEP 1: UPLOAD / PASTE */}
      {step === 'upload' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-indigo-600" />
                Upload Customer Excel / CSV / PDF
              </h2>
              <button
                onClick={handleDownloadSampleCsv}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
              >
                <Download className="w-3.5 h-3.5" />
                Sample CSV
              </button>
            </div>
            <p className="text-sm text-slate-500">
              Upload customer ki Excel (`.xlsx`), `.csv` ya `.pdf` sheet. System automatically Product Name, Model No./SKU, Brand aur Quantity detect karke catalog se match karega.
            </p>

            <label className="flex flex-col items-center justify-center border-2 border-dashed border-indigo-200 rounded-2xl p-10 bg-indigo-50/40 hover:bg-indigo-50/70 cursor-pointer transition">
              <Upload className="w-10 h-10 text-indigo-600 mb-3" />
              <span className="text-sm font-semibold text-slate-800">
                {parsing ? 'Parsing & Matching Catalog...' : 'Click to upload .xlsx, .csv, or .pdf'}
              </span>
              <span className="text-xs text-slate-500 mt-1">Max size 10 MB</span>
              <input
                type="file"
                accept=".xlsx,.xls,.csv,.pdf"
                onChange={handleFileUpload}
                disabled={parsing}
                className="hidden"
              />
            </label>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              Or Paste Product List / Model Numbers
            </h2>
            <p className="text-xs text-slate-500">
              Format: <code>Product Name, Model No, Qty, Brand</code> (one item per line)
            </p>
            <textarea
              rows={7}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={'Bosch Impact Drill, GSB 600, 10, Bosch\nFluke Multimeter, 117, 4, Fluke'}
              className="w-full p-3 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
            />
            <button
              onClick={handlePasteMatch}
              disabled={parsing}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold disabled:opacity-50"
            >
              {parsing ? 'Matching...' : 'Match Pasted Items'}
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: REVIEW MATCHES */}
      {step === 'review' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3 flex-wrap text-xs font-semibold">
              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                Total: {matchedRows.length}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
                Exact: {matchedRows.filter((r) => r.matchStatus === 'exact').length}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700">
                Suggested: {matchedRows.filter((r) => r.matchStatus === 'suggested').length}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-red-50 text-red-700">
                Excluded (Unavailable/Unmatched):{' '}
                {matchedRows.filter((r) => !r.confirmed || r.matchStatus === 'unmatched').length}
              </span>
            </div>

            <button
              onClick={loadMatchedIntoBuilder}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              Load Confirmed Items ({matchedRows.filter((r) => r.confirmed && r.matchedProduct).length})
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Include</th>
                  <th className="px-4 py-3">Customer Input (Name / Model)</th>
                  <th className="px-4 py-3">Qty</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Matched Catalog Product</th>
                  <th className="px-4 py-3">Swap / Search</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {matchedRows.map((row, idx) => (
                  <tr
                    key={idx}
                    className={
                      !row.confirmed || !row.matchedProduct
                        ? 'bg-slate-50/50 opacity-70'
                        : 'hover:bg-slate-50/70'
                    }
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        disabled={!row.matchedProduct || row.matchStatus === 'unmatched'}
                        checked={Boolean(row.confirmed && row.matchedProduct)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setMatchedRows((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, confirmed: checked } : r
                            )
                          );
                        }}
                        title={
                          row.matchedProduct
                            ? 'Confirm to include in quotation'
                            : 'Unavailable / unmatched — excluded from quotation'
                        }
                        className="w-4 h-4 accent-indigo-600 cursor-pointer disabled:cursor-not-allowed"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{row.rawName || '—'}</div>
                      <div className="text-xs text-slate-500">
                        Model: {row.rawModelNo || '—'} {row.rawBrand ? `· ${row.rawBrand}` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min={1}
                        value={row.quantity}
                        onChange={(e) => {
                          const qty = Math.max(1, Number(e.target.value) || 1);
                          setMatchedRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, quantity: qty } : r))
                          );
                        }}
                        className="w-16 px-2 py-1 border border-slate-200 rounded-lg text-sm"
                      />
                    </td>
                    <td className="px-4 py-3">
                      {row.matchStatus === 'exact' && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-full">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Exact ({row.confidence}%)
                        </span>
                      )}
                      {row.matchStatus === 'suggested' && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-1 rounded-full">
                          <AlertTriangle className="w-3.5 h-3.5" /> Suggested ({row.confidence}%)
                        </span>
                      )}
                      {row.matchStatus === 'manual' && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 bg-indigo-50 px-2 py-1 rounded-full">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Linked
                        </span>
                      )}
                      {row.matchStatus === 'unmatched' && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 bg-red-50 px-2 py-1 rounded-full">
                          <XCircle className="w-3.5 h-3.5" /> Unmatched
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {row.matchedProduct ? (
                        <div className="space-y-1">
                          <div className="font-medium text-slate-900">
                            {row.matchedProduct.name}
                          </div>
                          <div className="text-xs text-slate-500">
                            Brand: {row.matchedProduct.brand || '—'} · Cat:{' '}
                            {row.matchedProduct.category || '—'} · ₹
                            {formatPrice(row.matchedProduct.unitPrice)}
                          </div>
                          {row.alternatives && row.alternatives.length > 0 && (
                            <select
                              value={row.matchedProduct._id}
                              onChange={(e) => {
                                const chosenId = e.target.value;
                                const allOpts = [
                                  row.matchedProduct!,
                                  ...row.alternatives,
                                ];
                                const chosen = allOpts.find((o) => o._id === chosenId);
                                if (!chosen) return;
                                setMatchedRows((prev) =>
                                  prev.map((r, i) =>
                                    i === idx
                                      ? {
                                          ...r,
                                          matchedProduct: chosen,
                                          matchStatus: 'manual',
                                          confirmed: true,
                                        }
                                      : r
                                  )
                                );
                              }}
                              className="mt-1 text-[11px] px-2 py-1 border border-slate-200 rounded-lg bg-slate-50 text-slate-700 max-w-xs"
                            >
                              <option value={row.matchedProduct._id}>
                                Selected: {row.matchedProduct.name}
                              </option>
                              {row.alternatives.map((alt) => (
                                <option key={alt._id} value={alt._id}>
                                  Alt: {alt.name} (₹{formatPrice(alt.unitPrice)})
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-red-500 font-medium">
                          Not available / Unmatched — Quotation me show nahi hoga
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 relative">
                      <div className="flex items-center gap-1">
                        <Search className="w-3.5 h-3.5 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Search catalog..."
                          value={activeSwapIdx === idx ? swapSearchQuery : ''}
                          onChange={(e) => handleSwapSearch(e.target.value, idx)}
                          className="w-40 px-2 py-1 text-xs border border-slate-200 rounded-lg"
                        />
                      </div>
                      {activeSwapIdx === idx && swapResults.length > 0 && (
                        <div className="absolute right-4 z-30 mt-1 w-72 bg-white border border-slate-200 rounded-xl shadow-lg max-h-52 overflow-y-auto">
                          {swapResults.map((prod) => (
                            <button
                              key={prod._id}
                              type="button"
                              onClick={() => applyCatalogSwap(idx, prod)}
                              className="w-full text-left px-3 py-2 hover:bg-indigo-50 border-b border-slate-100 text-xs"
                            >
                              <div className="font-semibold text-slate-900">{prod.name}</div>
                              <div className="text-slate-500">
                                {prod.brand} · {prod.sku} · ₹{prod.finalPrice || prod.price}
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* STEP 3: BUILDER + BRAND & CATEGORY EXTRA DISCOUNTS */}
      {step === 'builder' && (
        <div className="space-y-6">
          {/* Brand & Category Extra Discount Filters */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-indigo-200 p-4 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Tag className="w-4 h-4 text-indigo-600" />
                Brand-Based Extra Discount Filter (%)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
                {uniqueBrands.map(({ brand, count }) => (
                  <div
                    key={brand}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                  >
                    <div className="truncate">
                      <div className="text-xs font-semibold text-slate-800 truncate">
                        {brand}
                      </div>
                      <div className="text-[11px] text-slate-500">{count} items</div>
                    </div>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step={0.5}
                        value={brandDiscounts[brand] || ''}
                        placeholder="0"
                        onChange={(e) =>
                          handleBrandDiscountChange(brand, Number(e.target.value))
                        }
                        className="w-16 px-2 py-1 text-xs border border-slate-300 rounded-lg text-right bg-white"
                      />
                      <span className="text-xs text-slate-500">%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-emerald-200 p-4 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Percent className="w-4 h-4 text-emerald-600" />
                Category-Based Extra Discount Filter (%)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
                {uniqueCategories.map(({ category, count }) => (
                  <div
                    key={category}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                  >
                    <div className="truncate">
                      <div className="text-xs font-semibold text-slate-800 truncate">
                        {category}
                      </div>
                      <div className="text-[11px] text-slate-500">{count} items</div>
                    </div>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step={0.5}
                        value={categoryDiscounts[category] || ''}
                        placeholder="0"
                        onChange={(e) =>
                          handleCategoryDiscountChange(category, Number(e.target.value))
                        }
                        className="w-16 px-2 py-1 text-xs border border-slate-300 rounded-lg text-right bg-white"
                      />
                      <span className="text-xs text-slate-500">%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Items Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-3">Product</th>
                    <th className="px-3 py-3">Brand / Category</th>
                    <th className="px-3 py-3">Qty</th>
                    <th className="px-3 py-3">MRP (₹)</th>
                    <th className="px-3 py-3">Base %</th>
                    <th className="px-3 py-3">Brand+Cat %</th>
                    <th className="px-3 py-3">Item Extra %</th>
                    <th className="px-3 py-3">Net Rate (₹)</th>
                    <th className="px-3 py-3">GST %</th>
                    <th className="px-3 py-3 text-right">Line Total</th>
                    <th className="px-3 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {totals.computedRows.map((it, idx) => (
                    <tr key={it.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5 min-w-[200px]">
                        <input
                          type="text"
                          value={it.name}
                          onChange={(e) =>
                            setItems((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, name: e.target.value } : row
                              )
                            )
                          }
                          className="w-full font-medium text-slate-900 bg-transparent border-b border-transparent focus:border-indigo-400 focus:outline-none"
                        />
                        <div className="text-[11px] text-slate-400">
                          Model/SKU: {it.modelNumber || it.sku || '—'} · HSN: {it.hsnCode}
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-medium text-slate-700">{it.brand}</div>
                        <div className="text-[11px] text-slate-400">{it.category}</div>
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="number"
                          min={1}
                          value={it.quantity}
                          onChange={(e) =>
                            setItems((prev) =>
                              prev.map((row, i) =>
                                i === idx
                                  ? { ...row, quantity: Math.max(1, Number(e.target.value) || 1) }
                                  : row
                              )
                            )
                          }
                          className="w-14 px-2 py-1 border border-slate-200 rounded-lg"
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="number"
                          min={0}
                          value={it.originalPrice}
                          onChange={(e) =>
                            setItems((prev) =>
                              prev.map((row, i) =>
                                i === idx
                                  ? {
                                      ...row,
                                      originalPrice: Number(e.target.value) || 0,
                                      unitPrice: Number(e.target.value) || 0,
                                    }
                                  : row
                              )
                            )
                          }
                          className="w-20 px-2 py-1 border border-slate-200 rounded-lg"
                        />
                      </td>
                      <td className="px-3 py-2.5">{it.discountPercent}%</td>
                      <td className="px-3 py-2.5 text-indigo-600 font-semibold">
                        +{it.brandExtraDiscountPercent + it.categoryExtraDiscountPercent}%
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={it.extraDiscountPercent}
                          onChange={(e) =>
                            setItems((prev) =>
                              prev.map((row, i) =>
                                i === idx
                                  ? {
                                      ...row,
                                      extraDiscountPercent: Math.max(
                                        0,
                                        Number(e.target.value) || 0
                                      ),
                                    }
                                  : row
                              )
                            )
                          }
                          className="w-14 px-2 py-1 border border-slate-200 rounded-lg"
                        />
                      </td>
                      <td className="px-3 py-2.5 font-semibold text-slate-900">
                        ₹{formatPrice(it.netUnitPrice)}
                      </td>
                      <td className="px-3 py-2.5">{it.gstRate}%</td>
                      <td className="px-3 py-2.5 text-right font-bold text-slate-900">
                        ₹{formatPrice(it.lineTotal)}
                      </td>
                      <td className="px-3 py-2.5">
                        <button
                          onClick={() =>
                            setItems((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-1 text-red-500 hover:bg-red-50 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Customer Details + Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <h3 className="font-bold text-slate-900">Customer & Delivery Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <input
                  type="text"
                  placeholder="Customer Name *"
                  value={customer.name}
                  onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                  className="px-3 py-2 border border-slate-200 rounded-xl"
                />
                <input
                  type="text"
                  placeholder="WhatsApp / Phone *"
                  value={customer.phone}
                  onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                  className="px-3 py-2 border border-slate-200 rounded-xl"
                />
                <input
                  type="email"
                  placeholder="Email"
                  value={customer.email}
                  onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                  className="px-3 py-2 border border-slate-200 rounded-xl"
                />
                <input
                  type="text"
                  placeholder="Company Name"
                  value={customer.companyName}
                  onChange={(e) =>
                    setCustomer({ ...customer, companyName: e.target.value })
                  }
                  className="px-3 py-2 border border-slate-200 rounded-xl"
                />
                <input
                  type="text"
                  placeholder="GSTIN"
                  value={customer.gstin}
                  onChange={(e) => setCustomer({ ...customer, gstin: e.target.value })}
                  className="px-3 py-2 border border-slate-200 rounded-xl"
                />
                <select
                  value={customer.billingState}
                  onChange={(e) =>
                    setCustomer({ ...customer, billingState: e.target.value })
                  }
                  className="px-3 py-2 border border-slate-200 rounded-xl bg-white"
                >
                  {INDIAN_STATES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Billing Address"
                  value={customer.billingAddress}
                  onChange={(e) =>
                    setCustomer({ ...customer, billingAddress: e.target.value })
                  }
                  className="sm:col-span-2 px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={sameAsBilling}
                  onChange={(e) => setSameAsBilling(e.target.checked)}
                />
                Shipping address same as billing
              </label>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3 text-sm">
              <h3 className="font-bold text-slate-900">Quotation Summary</h3>
              <div className="flex justify-between text-slate-600">
                <span>Original Value</span>
                <span>₹{formatPrice(totals.totalOriginal)}</span>
              </div>
              <div className="flex justify-between text-emerald-600">
                <span>Total Discount</span>
                <span>-₹{formatPrice(totals.totalProductDiscount)}</span>
              </div>
              <div className="flex justify-between items-center text-slate-600">
                <span>Extra Order Discount (₹)</span>
                <input
                  type="number"
                  min={0}
                  value={orderDiscount}
                  onChange={(e) => setOrderDiscount(Number(e.target.value) || 0)}
                  className="w-24 px-2 py-1 border border-slate-200 rounded-lg text-right"
                />
              </div>
              <div className="flex justify-between items-center text-slate-600">
                <span>Freight / Shipping (₹)</span>
                <input
                  type="number"
                  min={0}
                  value={shippingCost}
                  onChange={(e) => setShippingCost(Number(e.target.value) || 0)}
                  className="w-24 px-2 py-1 border border-slate-200 rounded-lg text-right"
                />
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Taxable Value</span>
                <span>₹{formatPrice(totals.totalTaxable)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{isIntrastate ? 'CGST + SGST' : 'IGST'}</span>
                <span>₹{formatPrice(totals.totalTax)}</span>
              </div>
              <div className="border-t pt-3 flex justify-between text-lg font-bold text-slate-900">
                <span>Grand Total</span>
                <span>₹{formatPrice(totals.grandTotal)}</span>
              </div>
              <button
                onClick={handleSaveBulkQuotation}
                disabled={saving}
                className="w-full mt-2 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving Bulk Quotation...' : 'Save Bulk Quotation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProtectedCreateBulkQuotationPage() {
  return (
    <WithAuth requiredRoles={['admin']}>
      <CreateBulkQuotationPage />
    </WithAuth>
  );
}
