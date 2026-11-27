
export interface DatabaseProduct {
  _id: string;
  name: string;
  description: string;
  longDescription?: string;
  price: number;
  discountPrice?: number;
  discountPercentage?: number;
  finalPrice?: number;
  stockQuantity: number;
  category: string;
  brand?: string;
  materials?: string;
  specifications?: Array<{
    _id?: string;
    key: string;
    value: string;
  }>;
  sku?: string;
  lowStockThreshold?: number;
  trackInventory?: boolean;
  viewCount?: number;
  wishlistCount?: number;
  relatedProducts?: string[];
  freeShipping?: boolean;
  returnPolicy?: string;
  slug?: string | { _id: string; name?: string; slug?: string };
  subSlug?: string | { _id: string; name?: string; slug?: string };
  urlSlug?: string;
  type?: 'own' | 'affiliate';
  affiliateLink?: string;
  tags?: string[];
  variants?: Array<{
    _id?: string;
    innerSlug?: string;
    innerSubSlug?: string;
    color: string;
    size: string;
    baseprice: number;
    discount?: number;
    finalprice: number;
    stock?: number;
    description?: string;
    variantDescription?: string;
    specification?: Array<{
      _id?: string;
      key: string;
      value: string;
    }>;
    sku?: string;
    price?: number;
    images?: string[];
    weight?: number;
  }>;
  productImages: string[];
  videoUrl?: string;
  deliveryCharges?: any[];
  defaultDeliveryCharge?: number;
  packingStandard?: string;
  reviews?: string[];
  rating?: number;
  totalReviews?: number;
  averageRating?: number;
  status?: 'active' | 'inactive' | 'draft';
  isFeatured?: boolean;
  isNewArrival?: boolean;
  sellerId?: string;
  sellerName?: string;
  sellerEmail?: string;
  sellerNumber?: number;
  features?: string[];
  notes?: string;
  weight?: number;
  dimensions?: string;
  warranty?: string;
  deletedBy?: string | null;
  isDeleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
  __v?: number;
}

/** Discounts above this threshold are almost certainly a catalog data error (wrong MRP) — suppress the badge. */
export const MAX_DISPLAY_DISCOUNT_PCT = 75;

export const calculateDiscountPercentage = (
  price: number,
  discountPrice?: number,
  discountPercentage?: number
): number => {
  let pct = 0;
  if (discountPercentage && discountPercentage > 0) {
    pct = Math.round(discountPercentage);
  } else if (discountPrice && price > discountPrice) {
    pct = Math.round(((price - discountPrice) / price) * 100);
  }
  return pct > MAX_DISPLAY_DISCOUNT_PCT ? 0 : pct;
};

export const calculateFinalPrice = (
  price: number,
  discountPrice?: number,
  discountPercentage?: number,
  finalPrice?: number
): number => {
  if (discountPercentage && discountPercentage > 0) {
    return Math.round((price - (price * discountPercentage / 100)) * 100) / 100;
  }
  if (finalPrice && finalPrice > 0) {
    return Math.round(finalPrice * 100) / 100;
  }
  if (discountPrice && discountPrice > 0) {
    return Math.round(discountPrice * 100) / 100;
  }
  return price;
};

// Default GST slab used when a product has no explicit rate (mirrors the checkout fallback).
export const DEFAULT_GST_RATE = 18;

export const getGstRate = (product?: { gstRate?: number | null } | null): number => {
  const rate = product?.gstRate;
  return typeof rate === 'number' && Number.isFinite(rate) && rate >= 0 ? rate : DEFAULT_GST_RATE;
};

export const roundOff = (price: number): number => {
  if (!price || isNaN(price) || price <= 0) return 0;
  const totalPaise = Math.round(price * 100);
  const rupees = Math.floor(totalPaise / 100);
  const paise = totalPaise % 100;
  return paise > 50 ? rupees + 1 : rupees;
};

export const formatPrice = (price: number): string => {
  if (price === 0) return "0";
  if (!price || isNaN(price)) return "0";
  if (price > 0 && price < 1) {
    return new Intl.NumberFormat("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(price);
  }
  if (price < 100 && Math.abs(price - Math.round(price)) > 0.001) {
    return new Intl.NumberFormat("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(price);
  }
  const rounded = Math.round(price);
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(rounded);
};

export const normalizeSlug = (slug?: string | { _id: string; name?: string; slug?: string }): string => {
  if (!slug) return '';
  if (typeof slug === 'string') return slug;
  return slug.slug || slug.name || slug._id || '';
};

export const transformDatabaseProduct = (dbProduct: DatabaseProduct): any => {
  const discountPercentage = calculateDiscountPercentage(
    dbProduct.price,
    dbProduct.discountPrice,
    dbProduct.discountPercentage
  );

  const finalPrice = calculateFinalPrice(
    dbProduct.price,
    dbProduct.discountPrice,
    dbProduct.discountPercentage,
    dbProduct.finalPrice
  );

  return {
    ...dbProduct,
    slug: normalizeSlug(dbProduct.slug),
    subSlug: normalizeSlug(dbProduct.subSlug),
    discountPercentage,
    finalPrice,
    discountPrice: discountPercentage > 0 ? finalPrice : undefined,
  };
};

export const validateProductData = (product: DatabaseProduct): string[] => {
  const errors: string[] = [];

  if (product.discountPercentage && product.finalPrice) {
    const expectedFinalPrice = product.price - (product.price * product.discountPercentage / 100);
    const priceDifference = Math.abs(expectedFinalPrice - product.finalPrice);
    if (priceDifference > 0.01) {
      errors.push(`Price calculation mismatch: Expected ${expectedFinalPrice.toFixed(2)}, got ${product.finalPrice.toFixed(2)}`);
    }
  }

  if (product.discountPrice && product.finalPrice) {
    const priceDifference = Math.abs(product.discountPrice - product.finalPrice);
    if (priceDifference > 0.01) {
      errors.push(`Discount price and final price mismatch: discountPrice=${product.discountPrice}, finalPrice=${product.finalPrice}`);
    }
  }

  if (!product.name?.trim()) {
    errors.push('Product name is required');
  }

  if (!product.description?.trim()) {
    errors.push('Product description is required');
  }

  if (product.price <= 0) {
    errors.push('Product price must be greater than 0');
  }

  if (product.stockQuantity < 0) {
    errors.push('Stock quantity cannot be negative');
  }

  return errors;
};

export function pruneProductForCard<T extends Record<string, any>>(p: T): T {
  if (!p || typeof p !== 'object') return p;

  const rawImages = (Array.isArray(p.productImages) && p.productImages.length > 0)
    ? p.productImages.filter(Boolean)
    : (Array.isArray(p.images) && p.images.length > 0)
    ? p.images.filter(Boolean)
    : (typeof p.image === 'string' && p.image)
    ? [p.image]
    : (Array.isArray(p.variants) && p.variants.some((v: any) => Array.isArray(v.images) && v.images.length > 0))
    ? p.variants.flatMap((v: any) => v.images || []).filter(Boolean)
    : [];

  const rawSlug = p.urlSlug || (typeof p.slug === 'object' ? (p.slug as any)?.slug : p.slug);
  const cleanSlug = typeof rawSlug === 'string' && rawSlug.trim() ? rawSlug.trim() : (typeof p.slug === 'string' && p.slug.trim() ? p.slug.trim() : String(p._id || ''));
  const firstVariant = Array.isArray(p.variants) ? p.variants[0] : undefined;
  const variantPrice = firstVariant?.baseprice || firstVariant?.price;
  const originalPrice = (p as any).mrp || variantPrice || p.price || 0;
  const variantFinalPrice = firstVariant?.finalprice;
  const computedFinalPrice = calculateFinalPrice(
    p.price,
    p.discountPrice,
    p.discountPercentage,
    p.finalPrice
  );
  const sellingPrice = variantFinalPrice || computedFinalPrice || originalPrice;
  const gst = getGstRate(p);

  return {
    _id: String(p._id || ''),
    name: String(p.name || ''),
    price: sellingPrice,
    mrp: originalPrice,
    discountPrice: sellingPrice,
    finalPrice: sellingPrice,
    gstRate: gst,
    stockQuantity: Number(p.stockQuantity ?? p.stock ?? 10),
    category: typeof p.category === 'string' ? p.category : (p.category?.name || 'Industrial Tools'),
    brand: typeof p.brand === 'string' ? p.brand : (p.brand?.name || undefined),
    productImages: rawImages[0] ? [rawImages[0]] : [],
    image: rawImages[0] || undefined,
    urlSlug: cleanSlug,
    slug: cleanSlug,
    rating: typeof p.rating === 'number' ? p.rating : undefined,
    averageRating: typeof p.averageRating === 'number' ? p.averageRating : undefined,
    totalReviews: typeof p.totalReviews === 'number' ? p.totalReviews : undefined,
  } as unknown as T;
}

/**
 * Strips 3rd-party supplier phone numbers, toll-free lines, and unverified dealer contacts
 * from product descriptions while strictly preserving all specs, part numbers, and dimensions.
 */
export function cleanProductDescription(text: string | null | undefined): string {
  if (!text || typeof text !== "string") return "";

  return text
    // Remove toll-free phrases (e.g. "Tollfree 18002666066", "Toll-free: 1800 266 6066")
    .replace(/(?:toll[\s-]?free|helpline|consumer[\s-]?care|contact|phone)[\s:]*(?:1800[\s-]?266[\s-]?6066|18002666066|(?:\+91[\s-]?)?78198[\s-]?19940)/gi, "")
    // Remove standalone unauthorized phone numbers
    .replace(/\b1800[\s-]?266[\s-]?6066\b/g, "")
    .replace(/\b18002666066\b/g, "")
    .replace(/(?:\+91[\s-]?)?78198[\s-]?19940\b/g, "")
    // Remove supplier support email addresses
    .replace(/\bcsc@pidilite\.com\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * Validates whether a barcode string is a valid GTIN (GTIN-8, GTIN-12/UPC, GTIN-13/EAN, or GTIN-14)
 * conforming to official GS1 length requirements and Mod-10 check digit algorithm.
 */
export function isValidGtin(barcode?: unknown): boolean {
  if (typeof barcode !== "string") return false;
  const clean = barcode.trim().replace(/[\s-]/g, "");
  // GTIN can strictly only be 8, 12, 13, or 14 digits (9, 10, 11 are invalid)
  if (!/^(?:\d{8}|\d{12}|\d{13}|\d{14})$/.test(clean)) {
    return false;
  }
  // All zeroes or repetitive dummy barcodes (e.g. 00000000, 11111111) are rejected by Google
  if (/^0+$/.test(clean) || /^(\d)\1+$/.test(clean)) {
    return false;
  }
  // GS1 Modulo-10 Check Digit algorithm
  const digits = clean.split("").map(Number);
  const checkDigit = digits.pop()!;
  let sum = 0;
  for (let i = digits.length - 1; i >= 0; i--) {
    const weight = (digits.length - 1 - i) % 2 === 0 ? 3 : 1;
    sum += digits[i] * weight;
  }
  const expectedCheckDigit = (10 - (sum % 10)) % 10;
  return checkDigit === expectedCheckDigit;
}

/**
 * Validates whether an MPN (Manufacturer Part Number) string complies with Google Merchant specifications:
 * - Between 2 and 70 characters
 * - Not a description, sentence, dummy text, or internal database ID
 */
export function isValidMpn(mpn?: unknown): boolean {
  if (typeof mpn !== "string") return false;
  const clean = mpn.trim();
  if (clean.length < 2 || clean.length > 70) return false;
  if (/^(n\/?a|none|null|nil|undefined|0|-)$/i.test(clean)) return false;
  // If it contains newlines, colons, or punctuation from description paragraphs, reject it
  if (/[\n\r:;,]/.test(clean)) return false;
  if ((clean.match(/\s+/g) || []).length > 3) return false;
  // Must not be internal MongoDB ID or raw PRD- SKU
  if (/^[0-9a-fA-F]{24}$/.test(clean) || clean.startsWith("PRD-")) return false;
  return true;
}

/**
 * Extracts a clean model number / MPN if a seller entered a descriptive sentence into the model specification.
 */
export function cleanMpnCandidate(raw?: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const str = raw.trim();
  if (isValidMpn(str)) return str;
  // Try splitting by common spec sentence delimiters (" - ", " : ", "Type of Product", "Blade", "Length", etc.)
  const parts = str.split(/\s+[-–—]\s+|\s*[:\n\r]\s*|\s+(?:Type\s+of\s+Product|Size|Weight|Blade|Capacity|Color|Dimensions?|Material|Power|Range|Standard|Output|Control|Sensor|Count|Reset|Input|Panel)\b/i);
  if (parts && parts[0]) {
    const firstPart = parts[0].trim();
    if (isValidMpn(firstPart) && !/^(the|item|product|brand|model|specification|details?|black|white|yellow)$/i.test(firstPart)) {
      return firstPart;
    }
  }
  return undefined;
}

/**
 * Resolves a reliable Manufacturer Part Number (MPN) for Product Schema and Google Merchant Center feeds.
 * Uses real manufacturer model numbers from modelNumber or specifications, falling back to clean model portions of SKU.
 */
export function resolveProductMpn(product: any): string | undefined {
  if (!product) return undefined;
  if (product.mpn) {
    const cleaned = cleanMpnCandidate(product.mpn);
    if (cleaned) return cleaned;
  }
  if (product.modelNumber) {
    const cleaned = cleanMpnCandidate(product.modelNumber);
    if (cleaned) return cleaned;
  }
  if (Array.isArray(product.specifications)) {
    const spec = product.specifications.find((s: any) =>
      s && s.key && /^(model|model\s*number|model\s*no\.?|item\s*model\s*number|part\s*number)$/i.test(String(s.key).trim())
    );
    if (spec && spec.value) {
      const cleaned = cleanMpnCandidate(spec.value);
      if (cleaned) return cleaned;
    }
  }
  if (typeof product.sku === "string" && product.sku.startsWith("PRD-")) {
    const parts = product.sku.split("-");
    if (parts.length >= 3) {
      const candidate = parts.slice(2).join("-").toUpperCase();
      if (isValidMpn(candidate)) {
        return candidate;
      }
    }
  }
  return undefined;
}

/**
 * Resolves valid Global Trade Item Number (GTIN / EAN / UPC) from product attributes and specifications.
 * Strictly verifies against GS1 Mod-10 check digit to prevent Google Search Console "Invalid GTIN" errors.
 */
export function resolveProductGtin(product: any): string | undefined {
  if (!product) return undefined;
  const candidates: unknown[] = [product.gtin, product.barcode, product.ean, product.upc];
  if (Array.isArray(product.specifications)) {
    for (const spec of product.specifications) {
      if (
        spec &&
        spec.key &&
        /^(gtin|gtin13|gtin-13|gtin14|gtin-14|gtin8|gtin-8|ean|ean13|ean-13|upc|upc-a|barcode|ean\s*\/\s*barcode)$/i.test(
          String(spec.key).trim()
        )
      ) {
        if (spec.value) candidates.push(spec.value);
      }
    }
  }
  for (const c of candidates) {
    if (typeof c === "string") {
      const parts = c.split(/[,;\/]/);
      for (const p of parts) {
        const clean = p.trim().replace(/[\s-]/g, "");
        if (isValidGtin(clean)) return clean;
      }
    }
  }
  return undefined;
}
