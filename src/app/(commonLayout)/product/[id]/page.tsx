
import { cache, Suspense } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import ProductDetails from "../productDetails";
import OptimizedBannerManager from "../../../components/banners/OptimizedBannerManager";
import { BannerType } from "../../../components/banners/types";
import ProductSchema, { buildEnrichedProductDescription } from "../../../components/seo/ProductSchema";
import BreadcrumbSchema from "../../../components/seo/BreadcrumbSchema";
import WebPageSchema from "../../../components/seo/WebPageSchema";
import FaqSchema from "../../../components/seo/FaqSchema";
import { slugify } from "@/lib/utils/slug";
import { normalizeBrandName } from "@/lib/utils/brand";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";
import { calculateFinalPrice, formatPrice, cleanProductDescription, resolveProductMpn, resolveProductGtin } from "@/lib/utils/productUtils";
import { clampTitle, clampDescription } from "@/lib/utils/seoClamp";
import { SITE_URL } from "@/app/lib/sitemapUtils";
import Link from "next/link";
import RelatedProductsSection from "./RelatedProductsSection";
import ProductReviewsSection from "./ProductReviewsSection";

export const revalidate = 86400;
export const dynamicParams = true;

type tParams = { id: string };

export async function generateStaticParams() {
  const topProductSlugs = [
    "ingersoll-rand-adg20kmx-air-angle-die-grinder",
  ];
  try {
    const apiBase = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;
    if (apiBase) {
      const res = await fetch(`${apiBase}/product/featured?limit=30&compact=true`, {
        next: { revalidate: 86400 },
      });
      if (res.ok) {
        const json = await res.json();
        const list = Array.isArray(json.data) ? json.data : [];
        const fetched = list.map((p: any) => p.urlSlug || p.slug).filter(Boolean);
        const combined = Array.from(new Set([...topProductSlugs, ...fetched])).slice(0, 30);
        return combined.map((id) => ({ id }));
      }
    }
  } catch {
    // fallback
  }
  return topProductSlugs.map((id) => ({ id }));
}

const getProduct = cache(async (id: string) => {
  try {
    let cleanId = id ? id.trim() : "";
    try {
      while (cleanId.includes("%")) {
        const decoded = decodeURIComponent(cleanId);
        if (decoded === cleanId) break;
        cleanId = decoded;
      }
    } catch {
      // fallback to current cleanId
    }
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(cleanId);
    const encodedId = encodeURIComponent(cleanId);
    const apiBase = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5055/api";
    const apiUrl = isObjectId
      ? `${apiBase}/product/${encodedId}`
      : `${apiBase}/product/url-slug/${encodedId}`;
    const res = await fetch(apiUrl, {
      cache: process.env.NODE_ENV === "development" ? "no-store" : "default",
      next: { revalidate: 86400, tags: [`product-${encodedId}`] },
    });
    if (!res.ok) return null;
    const json = await res.json();
    if (json && json.data) {
      if (typeof json.data.description === "string") {
        json.data.description = cleanProductDescription(json.data.description);
      }
      if (typeof json.data.longDescription === "string") {
        json.data.longDescription = cleanProductDescription(json.data.longDescription);
      }
      if (Array.isArray(json.data.specifications)) {
        json.data.specifications = json.data.specifications.map((s: any) => ({
          ...s,
          value: cleanProductDescription(s.value),
        }));
      }
    }
    return json;
  } catch (err) {
    console.error("Error fetching product details:", err);
    return null;
  }
});

const getDynamicProductPageContent = cache(async (slugOrId: string) => {
  try {
    const apiBase = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;
    if (!apiBase) return null;
    const route = `/product/${slugOrId}`;
    const res = await fetch(
      `${apiBase}/marketing/page-content/by-route?route=${encodeURIComponent(route)}`,
      {
        next: { revalidate: 86400, tags: [`product-page-content-${slugOrId}`] },
      }
    );
    if (!res.ok) return null;
    const json = await res.json();
    if (json?.data && (json.data.status === "Published" || json.data.status === "published")) {
      return json.data;
    }
    return null;
  } catch {
    return null;
  }
});

function getComposedProductName(product: any): string {
  if (!product) return "";
  const name = typeof product.name === "string" ? product.name.trim() : String(product.name || "").trim();
  const brand = typeof product.brand === "string" && product.brand.trim() !== "" ? product.brand.trim() : "";
  
  if (brand && !name.toLowerCase().includes(brand.toLowerCase())) {
    return `${brand} ${name}`;
  }
  return name;
}



export async function generateMetadata({ params }: { params: Promise<tParams> }) {
  const { id } = await params;

  try {
    const productData = await getProduct(id);
    if (!productData || !productData.data) {
      notFound();
    }

    const product = productData.data;
    let decodedParamId = id;
    let decodedProductSlug = product.urlSlug || "";
    try {
      decodedParamId = decodeURIComponent(id);
      decodedProductSlug = decodeURIComponent(product.urlSlug || "");
    } catch {
      // fallback
    }
    if (product.urlSlug && decodedParamId !== decodedProductSlug) {
      permanentRedirect(`/product/${product.urlSlug}`);
    }

    const effectiveSlug = product.urlSlug || product._id;
    const dynamicContent = await getDynamicProductPageContent(effectiveSlug);
    const canonicalUrl = `${SITE_URL}/product/${effectiveSlug}`;
    const composedName = getComposedProductName(product) || product.name || "Product";
    // Use the selling price (what the page and Product schema show, GST-exclusive), not the MRP in
    // `price`, so the SERP title matches the on-page and structured-data price.
    const sellingPrice = calculateFinalPrice(
      product.price,
      product.discountPrice,
      product.discountPercentage,
      product.finalPrice
    );
    // Round to integer rupees for clean SERP title (e.g. ₹1,570 rather than ₹1,570.32)
    const roundedSellingPrice = Math.round(sellingPrice);
    const priceStr = !product.isPriceOnRequest && !product.priceNeedsReview && roundedSellingPrice > 0 ? ` at ₹${formatPrice(roundedSellingPrice)}` : "";
    const hasBrandInName = product.brand && product.name && product.name.toLowerCase().includes(product.brand.toLowerCase());
    const brandPrefix = product.brand && !hasBrandInName ? `${product.brand} ` : "";

    // Product titles are rendered as-is (the commonLayout title has no "| Optima Connect" template),
    // so the 60-character budget applies to the title alone.
    const MAX_TITLE = 60;
    let pageTitle = dynamicContent?.metaTitle?.trim() || product.seoTitle?.trim() || "";
    if (!pageTitle) {
      const shortName = product.seoShortName?.trim() || "";
      const baseName = shortName || composedName || product.name || "Product";
      const hasBrand = product.brand && baseName.toLowerCase().includes(product.brand.toLowerCase());
      const brandStr = product.brand && !hasBrand ? `${product.brand} ` : "";

      if (priceStr) {
        pageTitle = `Buy ${brandStr}${baseName}${priceStr}`;
        if (pageTitle.length > MAX_TITLE) {
          pageTitle = `Buy ${baseName}${priceStr}`;
        }
        if (pageTitle.length > MAX_TITLE) {
          pageTitle = `${brandStr}${baseName}${priceStr}`;
        }
        if (pageTitle.length > MAX_TITLE) {
          pageTitle = `${baseName}${priceStr}`;
        }
        if (pageTitle.length > MAX_TITLE) {
          // Truncate baseName cleanly at word boundary to preserve priceStr within 60 chars
          const maxNameLen = MAX_TITLE - priceStr.length;
          const cut = baseName.slice(0, maxNameLen);
          const lastSpace = cut.lastIndexOf(" ");
          const fitted = lastSpace > 15 ? cut.slice(0, lastSpace) : cut;
          pageTitle = `${fitted}${priceStr}`;
        }
      } else {
        pageTitle = `Buy ${brandStr}${baseName}`.slice(0, MAX_TITLE);
      }

      if (pageTitle.length + 15 <= MAX_TITLE) {
        pageTitle = `${pageTitle} | Optima Connect`;
      }
    }

    let metaDesc = dynamicContent?.metaDescription?.trim() || product.seoDescription?.trim() || "";
    if (!metaDesc) {
      const shortName = product.seoShortName?.trim() || "";
      const baseName = shortName || composedName || product.name;
      const hasBrand = product.brand && baseName.toLowerCase().includes(product.brand.toLowerCase());
      const brandStr = product.brand && !hasBrand ? `${product.brand} ` : "";
      const intro = `Buy ${brandStr}${baseName} online${priceStr ? `${priceStr} + GST` : ""} on Optima Connect.`;
      const usps = [
        "GST Invoice",
        "Fast Delivery",
        "100% Original",
        "Wholesale Rates",
      ];
      // Append complete USPs without cutting words or appending trailing ellipsis "..."
      let builtDesc = intro.length > 155 ? `${intro.slice(0, 150)}.` : intro;
      for (const usp of usps) {
        const candidate = `${builtDesc} ✔ ${usp}`;
        if (candidate.length <= 155) {
          builtDesc = candidate;
        }
      }
      metaDesc = builtDesc;
    }

    const rawFirstImage = product.productImages?.[0] || "";
    const firstImage = rawFirstImage ? (getOptimizedImageUrl(rawFirstImage, '1000') || rawFirstImage) : "";

    return {
      title: clampTitle(pageTitle, 60),
      description: clampDescription(metaDesc, 155),
      keywords: product.tags?.join(', ') || `${product.name}, ${product.brand || ''}, industrial tools Delhi NCR`,
      robots: (dynamicContent?.noindex || (product as any)?.noindex)
        ? {
            index: false,
            follow: true,
            googleBot: {
              index: false,
              follow: true,
            },
          }
        : {
            index: true,
            follow: true,
            googleBot: {
              index: true,
              follow: true,
              "max-image-preview": "large",
              "max-snippet": -1,
            },
          },
      alternates: {
        canonical: canonicalUrl,
      },
      openGraph: {
        title: pageTitle,
        description: clampDescription(cleanProductDescription(product.description || metaDesc), 155),
        url: canonicalUrl,
        images: firstImage
          ? [
              {
                url: firstImage,
                width: 800,
                height: 600,
                alt: composedName,
              },
            ]
          : [],
      },
    };
  } catch (error: any) {
    if (
      error?.digest?.startsWith?.("NEXT_") ||
      error?.message === "NEXT_REDIRECT" ||
      error?.message === "NEXT_NOT_FOUND"
    ) {
      throw error;
    }
    return {
      title: "Product Page - Optima Connect",
      description: "Explore the finest products at Optima Connect.",
    };
  }
}

const ProductPage = async ({ params }: { params: Promise<tParams> }) => {
  const { id } = await params;

  // brand list has no dependency on the resolved product (or the URL param),
  // so it can be fetched in parallel with getProduct instead of after it.
  const [productData, brandsResponse] = await Promise.all([
    getProduct(id),
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/brand?compact=true`, {
      next: { revalidate: 3600 },
    }).catch(() => null),
  ]);

  if (!productData || !productData.data) {
    notFound();
  }

  const product = {
    ...productData,
    data: {
      ...productData.data,
      category: productData.data.category || 'Electronics'
    }
  };

  let decodedParamId = id;
  let decodedProductSlug = product.data.urlSlug || "";
  try {
    decodedParamId = decodeURIComponent(id);
    decodedProductSlug = decodeURIComponent(product.data.urlSlug || "");
  } catch {
    // fallback
  }

  if (product.data.urlSlug && decodedParamId !== decodedProductSlug) {
    permanentRedirect(`/product/${product.data.urlSlug}`);
  }

  try {

    const sellerEmail = product.data.sellerEmail;

    // Only the seller's brand name/slug/logo are needed synchronously here -
    // they feed the "Visit the Store" link and brand-logo match shown right
    // next to the price, above the fold. The full seller profile (used to
    // render the interactive seller-profile-card with follow/rating),
    // related products and reviews are NOT needed for that shell, so their
    // fetching + rendering is pushed into Suspense-wrapped async sections
    // below instead of blocking this page's initial HTML/LCP image.
    let sellerSlug = "";
    let sellerName = product.data.sellerName || "";
    let sellerProfileLogo: string | null = null;
    let sellerProfileData: any = null;
    if (sellerEmail) {
      try {
        const sellerProfileResponse = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/seller/profile/${encodeURIComponent(sellerEmail)}?compact=true`,
          {
            next: { revalidate: 3600 },
            signal: AbortSignal.timeout(1200),
          }
        );
        if (sellerProfileResponse.ok) {
          const sellerProfileJson = await sellerProfileResponse.json();
          sellerProfileData = sellerProfileJson?.data || null;
          sellerSlug = sellerProfileData?.brand?.slug || "";
          sellerName = sellerProfileData?.brand?.name || sellerName;
          sellerProfileLogo = sellerProfileData?.brand?.logo || null;
        }
      } catch (err) {
        console.error("Failed to fetch seller profile for product:", err);
      }
    }

    const rawRating = Number(product.data.rating);
    const rawTotalReviews = Number(product.data.totalReviews);
    const hasStoredRating = !isNaN(rawRating) && rawRating > 0;
    const hasStoredReviews = !isNaN(rawTotalReviews) && rawTotalReviews > 0;
    const hasReviewIds = Array.isArray(product.data.reviews) && product.data.reviews.length > 0;

    let realReviews: any[] = [];
    if (hasStoredReviews || hasReviewIds || hasStoredRating) {
      try {
        const reviewsRes = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/reviews/${encodeURIComponent(product.data._id)}`,
          { next: { revalidate: 3600 } }
        );
        if (reviewsRes.ok) {
          const reviewsJson = await reviewsRes.json();
          realReviews = Array.isArray(reviewsJson?.data) ? reviewsJson.data : [];
        }
      } catch (err) {
        console.error("Failed to fetch product reviews for schema:", err);
      }
    }

    const calculatedTotalReviews = realReviews.length > 0
      ? realReviews.length
      : (hasStoredReviews ? rawTotalReviews : (hasStoredRating ? 1 : undefined));

    const calculatedRating = realReviews.length > 0
      ? realReviews.reduce((sum: number, r: any) => sum + (Number(r.rating) || 0), 0) / realReviews.length
      : (hasStoredRating ? rawRating : undefined);

    const effectiveRating = calculatedRating && calculatedRating > 0
      ? Math.round(calculatedRating * 10) / 10
      : undefined;

    const effectiveTotalReviews = calculatedTotalReviews && calculatedTotalReviews > 0
      ? calculatedTotalReviews
      : undefined;

    let brandLogo: string | null = null;
    if (brandsResponse?.ok) {
      try {
        const brandsJson = await brandsResponse.json();
        const brandsData = Array.isArray(brandsJson?.data) ? brandsJson.data : brandsJson;
        if (Array.isArray(brandsData) && product.data.brand) {
          const normalizedProductBrand = normalizeBrandName(product.data.brand);
          const matched = brandsData.find(
            (b: any) => normalizeBrandName(b.name) === normalizedProductBrand
          );
          brandLogo = matched?.logo || null;
        }
      } catch (err) {
        console.error("Failed to parse brand list for logo lookup:", err);
      }
    }

    const composedName = getComposedProductName(product.data) || product.data.name;
    const effectiveSlug = product.data.urlSlug || product.data._id;
    const dynamicContent = await getDynamicProductPageContent(effectiveSlug);
    const canonicalPath = `/product/${effectiveSlug}`;
    const primaryImage = product.data.productImages && product.data.productImages[0] ? getOptimizedImageUrl(product.data.productImages[0], "600") : null;

    return (
      <>
        {primaryImage && (
          <link rel="preload" as="image" href={primaryImage} fetchPriority="high" />
        )}
        <ProductSchema
          product={{
            _id: product.data._id,
            name: composedName,
            description: product.data.description,
            category: product.data.category,
            images: product.data.productImages,
            urlSlug: product.data.urlSlug,
            sku: product.data.sku,
            brand: product.data.brand,
            price: product.data.price,
            isPriceOnRequest: product.data.isPriceOnRequest,
            priceNeedsReview: product.data.priceNeedsReview,
            gstRate: product.data.gstRate,
            finalPrice: product.data.finalPrice,
            discountPrice: product.data.discountPrice,
            discountPercentage: product.data.discountPercentage,
            variants: product.data.variants,
            stockQuantity: product.data.stockQuantity,
            rating: effectiveRating,
            totalReviews: effectiveTotalReviews,
            videoUrl: product.data.videoUrl,
            sellerName: sellerName,
            sellerSlug: sellerSlug,
            specifications: product.data.specifications,
            // Real identifiers: manufacturer model number (MPN) and valid barcode (GTIN)
            gtin: resolveProductGtin(product.data),
            mpn: resolveProductMpn(product.data),
            createdAt: product.data.createdAt,
            // Real verified reviews from the database only (never fabricated)
            reviews: realReviews.map((r: any) => ({
              userName: r.userName || "Verified Buyer",
              rating: Number(r.rating) || 5,
              comment: r.comment || "",
              createdAt: r.createdAt,
            })),
            vendorOffers: product.data.vendorOffers,
          }}
        />
        <WebPageSchema
          path={canonicalPath}
          name={composedName}
          description={buildEnrichedProductDescription(composedName, product.data.description, product.data.brand, product.data.category)}
          dateModified={product.data.updatedAt || product.data.createdAt || new Date().toISOString()}
        />
        <BreadcrumbSchema
          crumbs={[
            { name: "Home", path: "/" },
            { name: product.data.category, path: `/category/${slugify(product.data.category)}` },
            { name: product.data.name, path: `/product/${product.data.urlSlug || product.data._id}` },
          ]}
        />
        <FaqSchema
          faqs={[
            ...(Array.isArray(dynamicContent?.faqs) && dynamicContent.faqs.length > 0
              ? dynamicContent.faqs.map((f: any) => ({
                  question: f.question,
                  answer: f.answer,
                }))
              : []),
            {
              question: `What is the ${product.data.name}?`,
              answer: product.data.description || `The ${product.data.name} is a high-quality product designed for commercial and industrial applications, offering durability and performance.`
            },
            ...(product.data.materials ? [{
              question: `What materials are used to manufacture this product?`,
              answer: `This product is made from high-quality ${product.data.materials}, which ensures durability, long lifespan, and reliability in heavy-duty or industrial environments.`
            }] : []),
            ...(product.data.warranty && typeof product.data.warranty === 'string' ? [{
              question: `Does this product come with a warranty?`,
              answer: `Yes, the ${product.data.name} includes a ${product.data.warranty} warranty. This warranty covers manufacturing defects and structural issues under standard operating conditions.`
            }] : []),
            {
              question: `How do I choose the correct specifications or variants?`,
              answer: `You should check the specifications section below to match sizes, colors, and dimensions for your project. If you have questions about specific variants (such as sizes or packaging standard), you can submit an inquiry via the "Request Quote" or "Ask Question" sections.`
            },
          ]}
        />

        <div className="w-full px-4 sm:px-6 lg:px-12 pt-4">
          <nav aria-label="Breadcrumb" className="text-xs sm:text-sm text-gray-500 flex flex-wrap items-center gap-1">
            <Link href="/" prefetch={false} className="py-2.5 px-1 min-h-[44px] inline-flex items-center hover:text-orange-600 transition-colors">Home</Link>
            <span className="py-2.5 inline-flex items-center">/</span>
            <Link href={`/category/${slugify(product.data.category || 'industrial')}`} prefetch={false} className="py-2.5 px-1 min-h-[44px] inline-flex items-center hover:text-orange-600 transition-colors">
              {product.data.category || "Category"}
            </Link>
            <span className="py-2.5 inline-flex items-center">/</span>
            <span className="text-gray-800 font-medium truncate max-w-[200px] sm:max-w-xs py-2.5 px-1 min-h-[44px] inline-flex items-center">{product.data.name}</span>
          </nav>
        </div>

        <ProductDetails
          product={product}
          composedName={composedName}
          brandLogo={brandLogo}
          sellerName={sellerName}
          sellerSlug={sellerSlug}
          sellerProfileLogo={sellerProfileLogo}
          dynamicContent={dynamicContent}
          sellerProfileSlot={null}
          relatedProductsSlot={
            <Suspense fallback={<div className="h-64 w-full rounded-lg bg-gray-100 animate-pulse" />}>
              <RelatedProductsSection productId={product.data._id} />
            </Suspense>
          }
          reviewsSlot={
            <Suspense fallback={<div className="h-48 w-full rounded-lg bg-gray-100 animate-pulse" />}>
              <ProductReviewsSection productId={product.data._id} productName={product.data.name} initialReviews={realReviews} />
            </Suspense>
          }
        />
      </>
    );
  } catch (error: any) {
    if (error?.digest?.startsWith?.("NEXT_") || error?.message === "NEXT_REDIRECT" || error?.message === "NEXT_NOT_FOUND") {
      throw error;
    }
    console.error("Error loading product page:", error);
    notFound();
  }
};

export default ProductPage;
