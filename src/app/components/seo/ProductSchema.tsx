import JsonLd from "./JsonLd";
import { HANDLING_DAYS, RETURN_WINDOW_DAYS, TRANSIT_DAYS, shippingFeeForOrder } from "@/lib/constants/shipping";
import { SITE_URL, SITE_NAME } from "./seoConstants";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";
import { calculateFinalPrice, cleanProductDescription, isValidGtin, isValidMpn } from "@/lib/utils/productUtils";
import { slugify } from "@/lib/utils/slug";
import { parseYouTubeVideoId, buildYouTubeEmbedUrl, buildYouTubeThumbnailUrl, safeIsoDate } from "./VideoObjectSchema";

export interface ReviewInput {
  userName: string;
  rating: number;
  comment: string;
  createdAt?: string;
}

export interface VendorOfferItem {
  price: number;
  sellerName: string;
  sellerSlug?: string;
  inStock?: boolean;
}

export interface ProductVariantItem {
  _id?: string;
  name?: string;
  color?: string | string[];
  size?: string | string[];
  innerSlug?: string;
  price?: number;
  finalprice?: number;
  baseprice?: number;
  stock?: number;
  sku?: string;
  images?: string[];
  description?: string;
}

export function getVariantAttrString(val: unknown): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "string") return val.trim();
  if (Array.isArray(val)) {
    return val
      .map((item) => (typeof item === "string" ? item.trim() : String(item ?? "").trim()))
      .filter((s) => s.length > 0)
      .join(", ");
  }
  return String(val).trim();
}

export interface ProductSchemaInput {
  name: string;
  description?: string;
  category?: string;
  images?: string[];
  urlSlug?: string;
  _id: string;
  sku?: string;
  brand?: string;
  finalPrice?: number;
  price: number;
  gstRate?: number;
  discountPrice?: number;
  discountPercentage?: number;
  variants?: ProductVariantItem[];
  isPriceOnRequest?: boolean;
  priceNeedsReview?: boolean;
  stockQuantity?: number;
  rating?: number;
  totalReviews?: number;
  videoUrl?: string;
  sellerName?: string;
  sellerSlug?: string;
  specifications?: { key: string; value: string }[];
  gtin?: string;
  mpn?: string;
  createdAt?: string;
  reviews?: ReviewInput[];
  vendorOffers?: VendorOfferItem[];
}

export function safeParsePrice(val: unknown): number {
  if (typeof val === "number" && !isNaN(val) && val > 0) return val;
  if (typeof val === "string") {
    const cleaned = val.replace(/[^0-9.]/g, "");
    const num = parseFloat(cleaned);
    if (!isNaN(num) && num > 0) return num;
  }
  return 0;
}

export function buildEnrichedProductDescription(
  name?: string,
  rawDescription?: string,
  brand?: string,
  category?: string
): string {
  const safeName = typeof name === "string" ? name : String(name || "");
  const clean = cleanProductDescription((typeof rawDescription === "string" ? rawDescription : "").trim().replace(/\s+/g, " "));
  if (clean.length >= 200) {
    return clean;
  }
  const brandPart = brand && typeof brand === "string" && !safeName.toLowerCase().includes(brand.toLowerCase()) ? `${brand} ` : "";
  const catPart = category && typeof category === "string" ? ` in ${category}` : "";
  const boilerplate = `Engineered for professional and industrial applications, the ${brandPart}${safeName}${catPart} delivers high precision, long service life, and reliable performance. Available for bulk and retail procurement with official GST tax invoice, verified warranty support, and fast pan-India shipping on Optima Connect.`;
  if (!clean) {
    return boilerplate;
  }
  return `${clean} ${boilerplate}`;
}

export default function ProductSchema({ product }: { product: ProductSchemaInput }) {
  const canonicalUrl = `${SITE_URL}/product/${product.urlSlug || product._id}`;
  
  // Robust price extraction converting numeric strings or numbers safely
  const rawPrice = safeParsePrice(product.price);
  const rawFinalPrice = safeParsePrice(product.finalPrice);
  const rawDiscountPrice = safeParsePrice(product.discountPrice);
  const rawDiscountPct = safeParsePrice(product.discountPercentage);

  let resolvedPrice = 0;
  // Same resolution the product page uses (discount % first), so schema and visible price never differ.
  const pagePrice = calculateFinalPrice(rawPrice, rawDiscountPrice, rawDiscountPct, rawFinalPrice);
  const parsedPagePrice = safeParsePrice(pagePrice);

  if (parsedPagePrice > 0 && rawDiscountPct > 0) {
    resolvedPrice = parsedPagePrice;
  } else if (rawFinalPrice > 0) {
    resolvedPrice = rawFinalPrice;
  } else if (rawPrice > 0) {
    resolvedPrice = rawPrice;
  } else if (rawDiscountPrice > 0) {
    resolvedPrice = rawDiscountPrice;
  }

  // Check variants if price is still 0
  const variantPrices: number[] = [];
  if (Array.isArray(product.variants) && product.variants.length > 0) {
    for (const v of product.variants) {
      if (!v) continue;
      const vp = safeParsePrice(v.finalprice) || safeParsePrice(v.price) || safeParsePrice(v.baseprice);
      if (vp > 0) {
        variantPrices.push(vp);
      }
    }
  }

  if (resolvedPrice <= 0 && variantPrices.length > 0) {
    resolvedPrice = Math.min(...variantPrices);
  }

  // Structured-data price must match the price shown on the page (the GST-exclusive selling price),
  // otherwise Google flags a price mismatch between the schema and the rendered page.
  // The page formats prices with formatPrice (sub-rupee & fractional prices retain 2 decimals).
  let numericPrice = 0;
  if (resolvedPrice > 0) {
    if (resolvedPrice < 1 || (resolvedPrice < 100 && Math.abs(resolvedPrice - Math.round(resolvedPrice)) > 0.001)) {
      numericPrice = Number(resolvedPrice.toFixed(2));
    } else {
      numericPrice = Math.round(resolvedPrice);
    }
    if (numericPrice === 0) {
      numericPrice = Number(resolvedPrice.toFixed(2)) || 0.01;
    }
  }

  const isQuoteOnly = product.isPriceOnRequest === true || product.priceNeedsReview === true;
  // Sub-rupee prices (₹0.xx) are almost always catalog errors — treat as no-price to avoid
  // emitting an Offer with an invalid price that Google will flag in GSC.
  const hasPrice = !isQuoteOnly && numericPrice >= 1;
  const nextYearDate = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

  const rawImages = (product.images && product.images.length > 0)
    ? product.images
    : [`${SITE_URL}/logo1.png`];

  const absoluteImages = rawImages
    .filter((img): img is string => typeof img === "string" && img.trim().length > 0)
    .map((img) => {
      const optimized = getOptimizedImageUrl(img, "1000") || img;
      if (optimized.startsWith("http://") || optimized.startsWith("https://")) {
        return optimized;
      }
      return `${SITE_URL}${optimized.startsWith("/") ? "" : "/"}${optimized}`;
    });

  // Build variants list if product has variants
  const rawVariantsList = Array.isArray(product.variants) && product.variants.length > 1
    ? product.variants.map((v, idx) => {
        if (!v) return null;
        const rawVp = safeParsePrice(v.finalprice) || safeParsePrice(v.price) || safeParsePrice(v.baseprice) || (hasPrice ? numericPrice : 0);
        const vNumeric = rawVp > 0
          ? ((rawVp < 1 || (rawVp < 100 && Math.abs(rawVp - Math.round(rawVp)) > 0.001))
              ? Number(rawVp.toFixed(2))
              : Math.round(rawVp))
          : (hasPrice ? numericPrice : 0);

        const variantHasPrice = hasPrice && vNumeric > 0;
        if (!variantHasPrice) return null;

        const variantImages = Array.isArray(v.images) && v.images.length > 0
          ? v.images.map((img) => {
              const opt = getOptimizedImageUrl(img, "1000") || img;
              return opt.startsWith("http") ? opt : `${SITE_URL}${opt.startsWith("/") ? "" : "/"}${opt}`;
            })
          : absoluteImages;

        const variantNameParts = [product.name];
        const vSizeStr = getVariantAttrString(v.size);
        const vColorStr = getVariantAttrString(v.color);

        if (v.name && typeof v.name === "string" && v.name.trim()) {
          variantNameParts.push(v.name.trim());
        } else {
          if (vSizeStr) variantNameParts.push(vSizeStr);
          if (vColorStr) variantNameParts.push(vColorStr);
        }
        const variantName = variantNameParts.filter(Boolean).join(" - ");

        return {
          "@type": "Product",
          name: variantName,
          description: buildEnrichedProductDescription(variantName, v.description || product.description, product.brand, product.category),
          sku: v.sku || `${product.sku || product._id}-V${idx + 1}`,
          image: variantImages,
          ...(vSizeStr ? { size: vSizeStr } : {}),
          ...(vColorStr ? { color: vColorStr } : {}),
          url: canonicalUrl,
          brand: {
            "@type": "Brand",
            name: product.brand || SITE_NAME,
            ...(product.brand && product.brand.trim().length > 0 && product.brand !== SITE_NAME
              ? { url: `${SITE_URL}/brand/${slugify(product.brand)}` }
              : {}),
          },
          offers: {
            "@type": "Offer",
            url: canonicalUrl,
            priceCurrency: "INR",
            price: vNumeric,
            priceSpecification: {
              "@type": "UnitPriceSpecification",
              price: vNumeric,
              priceCurrency: "INR",
              valueAddedTaxIncluded: false,
            },
            priceValidUntil: nextYearDate,
            availability: (v.stock ?? 1) > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            itemCondition: "https://schema.org/NewCondition",
            seller: {
              "@type": "Organization",
              name: product.sellerName || SITE_NAME,
              url: SITE_URL,
            },
            hasMerchantReturnPolicy: {
              "@type": "MerchantReturnPolicy",
              applicableCountry: "IN",
              returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
              merchantReturnDays: RETURN_WINDOW_DAYS,
              returnMethod: "https://schema.org/ReturnByMail",
              returnFees: "https://schema.org/ReturnFeesCustomerResponsibility",
              merchantReturnLink: `${SITE_URL}/return-policy`,
            },
            shippingDetails: {
              "@type": "OfferShippingDetails",
              shippingRate: {
                "@type": "MonetaryAmount",
                currency: "INR",
                value: shippingFeeForOrder(vNumeric),
              },
              shippingDestination: {
                "@type": "DefinedRegion",
                addressCountry: "IN",
              },
              deliveryTime: {
                "@type": "ShippingDeliveryTime",
                handlingTime: {
                  "@type": "QuantitativeValue",
                  minValue: HANDLING_DAYS.min,
                  maxValue: HANDLING_DAYS.max,
                  unitCode: "DAY",
                },
                transitTime: {
                  "@type": "QuantitativeValue",
                  minValue: TRANSIT_DAYS.min,
                  maxValue: TRANSIT_DAYS.max,
                  unitCode: "DAY",
                },
              },
            },
          },
        };
      })
    : [];

  const variantsList = rawVariantsList.filter((v): v is NonNullable<typeof v> => v !== null);
  const hasMultipleVariants = variantsList.length > 1;

  const variesBy: string[] = [];
  if (hasMultipleVariants && product.variants) {
    const hasSize = product.variants.some((v) => v && getVariantAttrString(v.size).length > 0);
    const hasColor = product.variants.some((v) => v && getVariantAttrString(v.color).length > 0);
    if (hasSize) variesBy.push("https://schema.org/size");
    if (hasColor) variesBy.push("https://schema.org/color");
    if (variesBy.length === 0) variesBy.push("https://schema.org/model");
  }

  const isMultiSeller = Array.isArray(product.vendorOffers) && product.vendorOffers.length > 1;

  let offersPayload: Record<string, unknown> | undefined = undefined;

  if (hasPrice) {
    if (hasMultipleVariants) {
      // For products with multiple variants, the root Product entity emits an AggregateOffer covering the variant price span
      const vPrices = variantsList
        .map((v) => (v.offers as any)?.price)
        .filter((p): p is number => typeof p === "number" && p > 0);
      const minVPrice = vPrices.length > 0 ? Math.min(...vPrices) : numericPrice;
      const maxVPrice = vPrices.length > 0 ? Math.max(...vPrices) : numericPrice;

      offersPayload = {
        "@type": "AggregateOffer",
        priceCurrency: "INR",
        lowPrice: Math.round(minVPrice * 100) / 100,
        highPrice: Math.round(maxVPrice * 100) / 100,
        offerCount: variantsList.length,
        offers: variantsList.map((v) => v.offers),
      };
    } else if (isMultiSeller && product.vendorOffers) {
      const validPrices = product.vendorOffers
        .map((o) => {
          if (!o.price || o.price <= 0) return 0;
          return (o.price < 1 || (o.price < 100 && Math.abs(o.price - Math.round(o.price)) > 0.001))
            ? Number(o.price.toFixed(2))
            : Math.round(o.price);
        })
        .filter((p) => p > 0);
      const lowPrice = validPrices.length > 0 ? Math.min(...validPrices) : numericPrice;
      const highPrice = validPrices.length > 0 ? Math.max(...validPrices) : numericPrice;

      if (validPrices.length > 1 && lowPrice > 0) {
        offersPayload = {
          "@type": "AggregateOffer",
          priceCurrency: "INR",
          lowPrice: Math.round(lowPrice * 100) / 100,
          highPrice: Math.round(highPrice * 100) / 100,
          offerCount: validPrices.length,
          offers: product.vendorOffers
            .filter((offer) => offer.price > 0)
            .map((offer) => {
              const offPrice = (offer.price < 1 || (offer.price < 100 && Math.abs(offer.price - Math.round(offer.price)) > 0.001))
                ? Number(offer.price.toFixed(2))
                : Math.round(offer.price);
              return {
                "@type": "Offer",
                url: canonicalUrl,
                priceCurrency: "INR",
                price: offPrice,
                priceSpecification: {
                  "@type": "UnitPriceSpecification",
                  price: offPrice,
                  priceCurrency: "INR",
                  valueAddedTaxIncluded: false,
                },
                priceValidUntil: nextYearDate,
                availability: offer.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
                itemCondition: "https://schema.org/NewCondition",
                seller: {
                  "@type": "Organization",
                  name: offer.sellerName || SITE_NAME,
                  url: SITE_URL,
                },
                hasMerchantReturnPolicy: {
                  "@type": "MerchantReturnPolicy",
                  applicableCountry: "IN",
                  returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
                  merchantReturnDays: RETURN_WINDOW_DAYS,
                  returnMethod: "https://schema.org/ReturnByMail",
                  returnFees: "https://schema.org/ReturnFeesCustomerResponsibility",
                  merchantReturnLink: `${SITE_URL}/return-policy`,
                },
                shippingDetails: {
                  "@type": "OfferShippingDetails",
                  shippingRate: {
                    "@type": "MonetaryAmount",
                    currency: "INR",
                    value: shippingFeeForOrder(offPrice),
                  },
                  shippingDestination: {
                    "@type": "DefinedRegion",
                    addressCountry: "IN",
                  },
                  deliveryTime: {
                    "@type": "ShippingDeliveryTime",
                    handlingTime: {
                      "@type": "QuantitativeValue",
                      minValue: HANDLING_DAYS.min,
                      maxValue: HANDLING_DAYS.max,
                      unitCode: "DAY",
                    },
                    transitTime: {
                      "@type": "QuantitativeValue",
                      minValue: TRANSIT_DAYS.min,
                      maxValue: TRANSIT_DAYS.max,
                      unitCode: "DAY",
                    },
                  },
                },
              };
            }),
        };
      }
    }

    if (!offersPayload) {
      offersPayload = {
        "@type": "Offer",
        url: canonicalUrl,
        priceCurrency: "INR",
        price: numericPrice,
        priceSpecification: {
          "@type": "UnitPriceSpecification",
          price: numericPrice,
          priceCurrency: "INR",
          valueAddedTaxIncluded: false,
        },
        priceValidUntil: nextYearDate,
        availability: (product.stockQuantity ?? 0) > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
        itemCondition: "https://schema.org/NewCondition",
        ...(product.createdAt ? { validFrom: product.createdAt } : {}),
        seller: {
          "@type": "Organization",
          name: product.sellerName || SITE_NAME,
          url: SITE_URL,
        },
        hasMerchantReturnPolicy: {
          "@type": "MerchantReturnPolicy",
          applicableCountry: "IN",
          returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
          merchantReturnDays: RETURN_WINDOW_DAYS,
          returnMethod: "https://schema.org/ReturnByMail",
          returnFees: "https://schema.org/ReturnFeesCustomerResponsibility",
          merchantReturnLink: `${SITE_URL}/return-policy`,
        },
        shippingDetails: {
          "@type": "OfferShippingDetails",
          shippingRate: {
            "@type": "MonetaryAmount",
            currency: "INR",
            value: shippingFeeForOrder(numericPrice),
          },
          shippingDestination: {
            "@type": "DefinedRegion",
            addressCountry: "IN",
          },
          deliveryTime: {
            "@type": "ShippingDeliveryTime",
            handlingTime: {
              "@type": "QuantitativeValue",
              minValue: HANDLING_DAYS.min,
              maxValue: HANDLING_DAYS.max,
              unitCode: "DAY",
            },
            transitTime: {
              "@type": "QuantitativeValue",
              minValue: TRANSIT_DAYS.min,
              maxValue: TRANSIT_DAYS.max,
              unitCode: "DAY",
            },
          },
        },
      };
    }
  }

  const validReviews = Array.isArray(product.reviews)
    ? product.reviews.filter((r) => r && typeof r.comment === "string" && r.comment.trim().length > 0 && Number(r.rating) > 0)
    : [];

  let effectiveTotalReviews = (product.totalReviews && product.totalReviews > 0)
    ? product.totalReviews
    : validReviews.length;

  let effectiveRating = (product.rating && product.rating > 0)
    ? product.rating
    : validReviews.length > 0
      ? validReviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / validReviews.length
      : 0;

  // If a product has a rating > 0 but totalReviews is 0, reviewCount must be at least 1 for valid AggregateRating
  if (effectiveRating > 0 && effectiveTotalReviews <= 0) {
    effectiveTotalReviews = 1;
  }

  const hasAggregateRating = effectiveRating > 0 && effectiveTotalReviews > 0;
  const hasReviews = validReviews.length > 0;
  const hasOffers = offersPayload !== undefined;

  // GOOGLE SEARCH CONSOLE ELIGIBILITY GUARD:
  // Google's documentation states: A page claiming schema.org/Product MUST have either 'offers',
  // 'review', or 'aggregateRating'. If an item has no purchasable price (Price on Request / RFQ)
  // AND has no reviews or ratings, emitting schema.org/Product triggers the critical GSC error:
  // 'Either "offers", "review", or "aggregateRating" should be specified'.
  // For such catalog items, we emit schema.org/ItemPage so Google cleanly indexes the page
  // without any structured data validation errors.
  if (!hasOffers && !hasAggregateRating && !hasReviews) {
    const itemPageData: Record<string, unknown> = {
      "@context": "https://schema.org",
      "@type": "ItemPage",
      inLanguage: "en-IN",
      name: product.name,
      description: buildEnrichedProductDescription(product.name, product.description, product.brand, product.category),
      image: absoluteImages.length > 0 ? absoluteImages : [`${SITE_URL}/logo1.png`],
      url: canonicalUrl,
      mainEntity: {
        "@type": "Thing",
        name: product.name,
        description: buildEnrichedProductDescription(product.name, product.description, product.brand, product.category),
        image: absoluteImages.length > 0 ? absoluteImages : [`${SITE_URL}/logo1.png`],
        url: canonicalUrl,
        ...(product.brand ? {
          brand: {
            "@type": "Brand",
            name: product.brand,
            url: `${SITE_URL}/brand/${slugify(product.brand)}`,
          },
        } : {}),
      },
    };
    return <JsonLd data={itemPageData} />;
  }

  const ytVideoId = product.videoUrl ? parseYouTubeVideoId(product.videoUrl) : null;
  const validatedGtin = typeof product.gtin === "string" && isValidGtin(product.gtin) ? product.gtin : undefined;
  const validatedMpn = typeof product.mpn === "string" && isValidMpn(product.mpn) ? product.mpn : undefined;

  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    // ProductGroup is required when hasVariant/variesBy/productGroupID are present (Google Merchant Center)
    "@type": hasMultipleVariants ? "ProductGroup" : "Product",
    inLanguage: "en-IN",
    name: product.name,
    description: buildEnrichedProductDescription(product.name, product.description, product.brand, product.category),
    image: absoluteImages.length > 0 ? absoluteImages : [`${SITE_URL}/logo1.png`],
    // sku belongs on individual Product items, not on the ProductGroup root
    ...(!hasMultipleVariants ? { sku: product.sku || product._id } : {}),
    ...(validatedMpn ? { mpn: validatedMpn } : {}),
    ...(validatedGtin
      ? {
          gtin: validatedGtin,
          ...(validatedGtin.length === 13 ? { gtin13: validatedGtin } : {}),
          ...(validatedGtin.length === 12 ? { gtin12: validatedGtin } : {}),
          ...(validatedGtin.length === 8 ? { gtin8: validatedGtin } : {}),
          ...(validatedGtin.length === 14 ? { gtin14: validatedGtin } : {}),
        }
      : {}),
    url: canonicalUrl,
    brand: {
      "@type": "Brand",
      name: product.brand || SITE_NAME,
      ...(product.brand && product.brand.trim().length > 0 && product.brand !== SITE_NAME
        ? { url: `${SITE_URL}/brand/${slugify(product.brand)}` }
        : {}),
    },
    ...(hasMultipleVariants
      ? {
          productGroupID: product.sku || product._id,
          variesBy,
          hasVariant: variantsList,
        }
      : {}),
    ...(hasAggregateRating
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: Math.round(effectiveRating * 10) / 10,
            reviewCount: effectiveTotalReviews,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
    ...(hasReviews
      ? {
          review: validReviews.slice(0, 5).map((rev) => ({
            "@type": "Review",
            author: {
              "@type": "Person",
              name: rev.userName || "Verified Buyer",
            },
            reviewRating: {
              "@type": "Rating",
              ratingValue: rev.rating,
              bestRating: 5,
              worstRating: 1,
            },
            reviewBody: rev.comment,
            ...(rev.createdAt ? { datePublished: safeIsoDate(rev.createdAt).split("T")[0] } : {}),
          })),
        }
      : {}),
    ...(product.videoUrl
      ? {
          video: {
            "@type": "VideoObject",
            name: `${product.name} - Product Demonstration`,
            description: product.description || `Demonstration video for ${product.name}`,
            thumbnailUrl: ytVideoId
              ? [buildYouTubeThumbnailUrl(ytVideoId), ...(absoluteImages[0] ? [absoluteImages[0]] : [])]
              : absoluteImages[0] || `${SITE_URL}/logo1.png`,
            uploadDate: safeIsoDate(product.createdAt),
            contentUrl: product.videoUrl,
            ...(ytVideoId ? { embedUrl: buildYouTubeEmbedUrl(ytVideoId) } : {}),
          },
        }
      : {}),
    ...(Array.isArray(product.specifications) && product.specifications.length > 0
      ? {
          additionalProperty: product.specifications
            .filter((spec) => spec && spec.key && spec.value != null)
            .map((spec) => ({
              "@type": "PropertyValue",
              name: String(spec.key),
              value: cleanProductDescription(String(spec.value)),
            }))
            .filter((p) => typeof p.value === "string" && p.value.trim().length > 0),
        }
      : {}),
    ...(offersPayload ? { offers: offersPayload } : {}),
  };

  return <JsonLd data={data} />;
}
