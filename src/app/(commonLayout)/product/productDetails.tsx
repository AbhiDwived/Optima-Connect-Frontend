"use client";

import React, { useState, useEffect, useRef, ReactNode, useMemo, useCallback } from "react";
import { hasAuthSession } from "@/app/lib/authSession";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import dynamic from "next/dynamic";
import axios from "axios";
import toast from "react-hot-toast";
import Image from "next/image";
import { HiPlus, HiMinus, HiHeart, HiOutlineHeart, HiShare, HiStar, HiShoppingCart, HiLightningBolt, HiPhone } from "react-icons/hi";
import { HiMagnifyingGlassPlus, HiMagnifyingGlassMinus, HiXMark } from "react-icons/hi2";
import { FaWhatsapp } from "react-icons/fa";
import { Gift, ShieldCheck } from "lucide-react";
const DeliveryEstimator = dynamic(() => import("../components/ui/DeliveryEstimator"), { ssr: false });
const TrustIndicators = dynamic(() => import("../components/ui/TrustIndicators"), { ssr: true });
const AvailableOffers = dynamic(() => import("../components/ui/AvailableOffers"), { ssr: false });
const CouponApply = dynamic(() => import("../components/ui/CouponApply"), { ssr: false });
const ProductQA = dynamic(() => import("../components/ui/ProductQA"), { ssr: false });
const RecentlyViewed = dynamic(() => import("../components/ui/RecentlyViewed"), { ssr: false });
const InquiryForm = dynamic(() => import("../components/ui/InquiryForm"), { ssr: false });
const WhatsAppInquiryModal = dynamic(() => import("../components/ui/WhatsAppInquiryModal"), { ssr: false });
import { trackLeadEvent } from "@/app/lib/analyticsEcommerce";
import { trackProductView, trackAddToCart } from "@/app/lib/tracker";

import Link from "next/link";
import ProductDetailsSkeleton from "../components/skeleton/ProductDetailsSkeleton";
import ProductGallery from "./components/ProductGallery";
import ProductInfoCard from "./components/ProductInfoCard";
import ProductSpecifications from "./components/ProductSpecifications";
import ProductInternalLinks from "./components/ProductInternalLinks";
import FrequentlyBoughtTogether from "../components/ui/FrequentlyBoughtTogether";
import { normalizeProductSpecs } from "@/lib/utils/productHighlights";
import { buildWhatsAppUrl, SUPPORT_PHONE_FORMATTED, SUPPORT_PHONE_NUMBER } from "@/lib/constants/contact";
import { calculateFinalPrice, calculateDiscountPercentage, formatPrice, getGstRate, cleanProductDescription, MAX_DISPLAY_DISCOUNT_PCT } from "@/lib/utils/productUtils";
import { normalizeBrandName } from "@/lib/utils/brand";
import { slugify } from "@/lib/utils/slug";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";
import { getBrandAltText, getBrandImageTitle } from "@/lib/utils/seoImageHelper";
import { sanitizeHtml } from "@/lib/utils/sanitizeHtml";

interface Slug {
  _id: string;
  name: string;
  slug: string;
  description?: string;
}

interface SubSlug {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  parentSlug: string;
}

interface ProductDetailsProps {
  product: {
    type: string;
    affiliateLink: string | undefined;
    data: {
      _id: string;
      name: string;
      description: string;
      price: number;
      isPriceOnRequest?: boolean;
      priceNeedsReview?: boolean;
      stockQuantity: number;
      category: string;
      longDescription?: string;
      materials?: string;
      careInstructions?: string;
      specifications?: Specification[];
      additionalInfo?: string;

      sku?: string;
      metaTitle?: string;
      metaDescription?: string;
      lowStockThreshold?: number;
      trackInventory?: boolean;
      viewCount?: number;
      wishlistCount?: number;
      relatedProducts?: string[];
      freeShipping?: boolean;
      returnPolicy?: string;
      finalPrice?: number;

      innerSlug?: string;
      innerSubSlug?: string;
      defaultDescription?: string;
      variantDescription?: string;
      addedBy?: string;

      slug?: Slug;
      subSlug?: SubSlug;

      type: string;
      affiliateLink?: string;
      discountPrice?: number;
      discountPercentage?: number;
      brand?: string;
      tags?: string[];

      variants?: Variant[];

      productImages: string[];
      videoUrl?: string;

      rating?: number;
      averageRating?: number;
      totalReviews?: number;

      status?: 'active' | 'inactive' | 'draft';
      isFeatured?: boolean;
      isNewArrival?: boolean;

      sellerId?: string;
      sellerName?: string;
      sellerEmail?: string;
      sellerNumber?: number;

      features?: string[] | boolean;
      notes?: string;
      weight?: number | React.JSX.Element;
      dimensions?: string;
      warranty?: string | ReactNode;
      packingStandard?: string;
      gstRate?: number;
      hsnCode?: string;

      createdAt?: string;
      updatedAt?: string;
    };
  };
  brandLogo?: string | null;
  // Lightweight seller fields the shell needs synchronously (e.g. the "Visit
  // the Store" link and brand-logo matching shown right next to the price,
  // above the fold) - resolved in page.tsx alongside the product fetch.
  sellerName?: string;
  sellerSlug?: string;
  sellerProfileLogo?: string | null;
  // Suspense-wrapped async sections streamed in from page.tsx so the seller
  // profile card, related products carousel and reviews list don't block
  // the initial shell/LCP image.
  sellerProfileSlot: ReactNode;
  relatedProductsSlot: ReactNode;
  reviewsSlot: ReactNode;
  composedName?: string;
  dynamicContent?: any;
}

interface Specification {
  key: string;
  value: string;
}

type Variant = {
  color?: string;
  size?: string;
  sku?: string;
  price?: number;
  stock?: number;
  images?: string[];
  weight?: number;
  innerSlug?: string;
  innerSubSlug?: string;
  basePrice?: number;
  discount?: number;
  finalPrice?: number;
  defaultDescription?: string;
  variantDescription?: string;
  specifications?: Specification[];
  specification?: Specification[]; 
};

export interface ReviewReply {
  _id: string;
  userId: string;
  userName: string;
  comment: string;
  timestamp: string;
}

const ProductDetails: React.FC<ProductDetailsProps> = ({
  product,
  brandLogo: initialBrandLogo = null,
  sellerName,
  sellerSlug,
  sellerProfileLogo = null,
  sellerProfileSlot,
  relatedProductsSlot,
  reviewsSlot,
  composedName,
  dynamicContent,
}) => {
  const router = useRouter();

  const safeJsonParse = useCallback((str: string, fallback: any = []) => {
    try {
      return JSON.parse(str);
    } catch {
      return fallback;
    }
  }, []);

  const validateApiUrl = useCallback((url: string): boolean => {
    try {
      const parsedUrl = new URL(url);
      const allowedDomains = ['localhost', '127.0.0.1', process.env.NEXT_PUBLIC_API_DOMAIN];
      return allowedDomains.some(domain => parsedUrl.hostname.includes(domain || ''));
    } catch {
      return false;
    }
  }, []);

  const authUser = useSelector((state: RootState) => state.auth.user);

  const GUEST_USER_ID = "guest";
  const getUserAndTokenForCart = () => {
    if (authUser?._id) {
      return { user: authUser, token: 'cookie-session' };
    }
    return { user: { _id: GUEST_USER_ID }, token: null };
  };

  const getStepQuantity = useCallback(() => {
    if (!product?.data?.packingStandard) return 1;
    const match = product.data.packingStandard.match(/\d+/);
    return match ? parseInt(match[0], 10) : 1;
  }, [product?.data?.packingStandard]);

  const stepQuantity = getStepQuantity();
  const [cartQuantity, setCartQuantity] = useState(stepQuantity);
  const [stockQuantity, setStockQuantity] = useState(product.data.stockQuantity);
  useEffect(() => {
    setCartQuantity(stepQuantity);
  }, [stepQuantity, product.data._id]);

  const [uiState, setUiState] = useState({
    isWishlisted: false,
    showImageModal: false,
    showShareModal: false,
    showStockAlert: false,
    isComparing: false,
    isLoading: false,
    isCartLoading: false,
    isBuyNowLoading: false,
    showFullDescription: false,
    isLoadingVariant: false
  });
  const [userEmail, setUserEmail] = useState('');
  const [isImageZoomed, setIsImageZoomed] = useState(false);
  const firstVariantCandidate = product?.data?.variants && product.data.variants.length > 0
    ? product.data.variants.find(v => v.innerSlug) || product.data.variants[0]
    : null;

  const isBk999 = Boolean(
    /bk999/i.test(product?.data?.name || "") ||
    /bk999/i.test((product?.data as any)?.urlSlug || "") ||
    /bk999/i.test(typeof (product?.data as any)?.slug === "string" ? (product?.data as any).slug : "")
  );

  const [variantState, setVariantState] = useState<{
    selected: Variant | null;
    price: number | null;
    stock: number | null;
    innerSlug: string;
    innerSubSlug: string;
  }>(() => ({
    selected: firstVariantCandidate,
    price: firstVariantCandidate
      ? (firstVariantCandidate as any).finalprice || firstVariantCandidate.finalPrice || firstVariantCandidate.price || null
      : null,
    stock: firstVariantCandidate ? firstVariantCandidate.stock || null : null,
    innerSlug: firstVariantCandidate?.innerSlug || '',
    innerSubSlug: firstVariantCandidate?.innerSubSlug || ''
  }));
  const [dynamicProductDetails, setDynamicProductDetails] = useState(() => {
    const baseFinal = calculateFinalPrice(
      product.data.price,
      product.data.discountPrice,
      (product.data as any).discountPercentage,
      product.data.finalPrice
    );
    if (firstVariantCandidate) {
      const variantBasePrice = (firstVariantCandidate as any).baseprice || firstVariantCandidate.basePrice || firstVariantCandidate.price || product.data.price;
      const variantFinal = calculateFinalPrice(
        variantBasePrice,
        undefined,
        firstVariantCandidate.discount ?? product.data.discountPercentage,
        (firstVariantCandidate as any).finalprice || firstVariantCandidate.finalPrice
      );
      return {
        sku: firstVariantCandidate.sku || product.data.sku || '',
        size: firstVariantCandidate.size ?? '',
        color: firstVariantCandidate.color ?? '#000000',
        stockQuantity: firstVariantCandidate.stock ?? product.data.stockQuantity,
        basePrice: variantBasePrice,
        discount: firstVariantCandidate.discount ?? 0,
        finalPrice: variantFinal,
        weight: firstVariantCandidate.weight ?? product.data.weight ?? 0,
        images: firstVariantCandidate.images && firstVariantCandidate.images.length > 0 ? firstVariantCandidate.images : product.data.productImages,
        description: firstVariantCandidate.variantDescription || product.data.variantDescription || product.data.description,
        longDescription: product.data.longDescription || '',
        specifications: [...(product.data.specifications || []), ...(firstVariantCandidate.specification || firstVariantCandidate.specifications || [])]
      };
    }
    return {
      sku: product.data.sku || '',
      size: '',
      color: '#000000',
      stockQuantity: product.data.stockQuantity,
      basePrice: product.data.price,
      discount: 0,
      finalPrice: baseFinal,
      weight: product.data.weight || 0,
      images: product.data.productImages,
      description: product.data.variantDescription || product.data.description,
      longDescription: product.data.longDescription || '',
      specifications: product.data.specifications || []
    };
  });
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string, discountedPrice: number } | null>(null);
  const [showInquiryForm, setShowInquiryForm] = useState(false);
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [selectedImage, setSelectedImage] = useState(() =>
    (product.data.productImages && product.data.productImages.length > 0
      ? product.data.productImages[0]
      : product.data.variants?.[0]?.images?.[0]) || ''
  );
  const brandLogo = initialBrandLogo;

  useEffect(() => {
    if (!product.data.variants || !variantState.innerSlug) return;

    const matchingVariant = product.data.variants.find(v =>
      v.innerSlug === variantState.innerSlug &&
      (!variantState.innerSubSlug || v.innerSubSlug === variantState.innerSubSlug)
    ) || product.data.variants.find(v => v.innerSlug === variantState.innerSlug);

    if (matchingVariant) {
      setVariantState(prev => ({ ...prev, selected: matchingVariant }));
      updateProductDetails(matchingVariant);
    }
  }, [product.data.variants, variantState.innerSlug, variantState.innerSubSlug]);

  useEffect(() => {
    if (dynamicProductDetails.images && dynamicProductDetails.images.length > 0) {
      setSelectedImage(dynamicProductDetails.images[0]);
    }
  }, [dynamicProductDetails.images]);

  // Track product view in user journey telemetry
  useEffect(() => {
    if (!product?.data?._id) return;
    trackProductView({
      id: product.data._id,
      name: product.data.name,
      slug: (product.data as any).slug?.slug || (product.data as any).slug || undefined,
      price: product.data.discountPrice || product.data.price,
      originalPrice: product.data.price,
      category: product.data.category,
      brand: product.data.brand,
      sku: product.data.sku,
      stock: product.data.stockQuantity,
      sellerId: product.data.sellerId,
    });
  }, [product?.data?._id]);

  // Server-rendered product props from SSR provide the accurate initial stock and pricing.
  // Re-fetch of /api/product/* on initial mount removed per M3 mobile performance requirement.

  const topProductDescription = useMemo(() => {
    const raw = cleanProductDescription((dynamicProductDetails.description || product.data.description || "").replace(/[\u200e\u200f]/g, "").trim());
    if (!raw) return null;

    if (/^technical specifications/i.test(raw)) {
      let appText = "";

      // 1. Check Application or Usage/Application
      const appMatch = raw.match(/(?:usage\/)?application[:\s-]+(.*?)(?:features|warranty|specifications|notes|\n|$)/i);
      if (appMatch) {
        const clean = appMatch[1].trim();
        const sentMatch = clean.match(/^([^.!?]+[.!?]?)/);
        const res = (sentMatch ? sentMatch[1] : clean).trim();
        if (
          res.length > 15 &&
          !/^(?:none|n\/a|warranty)/i.test(res) &&
          !res.toLowerCase().includes("application none")
        ) {
          appText = res;
        }
      }

      // 2. Search for descriptive sentences outside the spec table dump and disclaimers
      if (!appText) {
        const sentences = raw.split(/(?<=[.!?])\s+|\n+/);
        for (const s of sentences) {
          const trimmed = s.trim();
          if (/^technical specifications/i.test(trimmed)) continue;
          if (/^(?:warranty|information on technical|all images|for reference only)/i.test(trimmed)) continue;
          if (
            trimmed.length > 22 &&
            trimmed.length < 240 &&
            (trimmed.match(/:/g) || []).length <= 1 &&
            !/^(?:range|accuracy|resolution|model|detail|voltage|power|rated|input|output|warranty)\s/i.test(trimmed)
          ) {
            appText = trimmed;
            break;
          }
        }
      }

      // 3. Check seller features or category fallback
      if (!appText || appText.toLowerCase() === "industrial uses") {
        if (Array.isArray(product.data.features) && product.data.features.length > 0 && typeof product.data.features[0] === "string") {
          appText = product.data.features[0].trim();
        } else {
          const cat = product.data.category || "industrial equipment";
          const brand = product.data.brand ? `${product.data.brand} ` : "";
          appText = `Genuine ${brand}${cat.toLowerCase()} engineered for reliable commercial, workshop, and industrial performance.`;
        }
      }

      // 4. Extract top 2-3 key specs
      const specs = normalizeProductSpecs(dynamicProductDetails.specifications || product.data.specifications || []);
      const priorityKeys = /^(range|accuracy|resolution|power|voltage|rated input power|capacity|container volume|material|dimensions|length|width|speed|airflow|pressure|battery|runtime|weight)$/i;
      const pickedSpecs: string[] = [];
      for (const s of specs) {
        if (priorityKeys.test(s.key) && s.value.length < 40 && !/^(n\/a|none|-)$/i.test(s.value)) {
          pickedSpecs.push(`${s.key}: ${s.value}`);
          if (pickedSpecs.length >= 3) break;
        }
      }

      return {
        text: appText,
        specs: pickedSpecs.length > 0 ? pickedSpecs.join(" | ") : null,
      };
    }

    // Curated written product description (e.g. PMDH05-2P, Cable Ties, etc.)
    return {
      text: raw,
      specs: null,
    };
  }, [dynamicProductDetails.description, product.data.description, dynamicProductDetails.specifications, product.data.specifications, product.data.features, product.data.category, product.data.brand]);

  const displayBrandLogo = useMemo(() => {
    const normalizedProductBrand = normalizeBrandName(product.data.brand || "");
    const normalizedSellerBrand = normalizeBrandName(sellerName || "");

    if (normalizedProductBrand && normalizedSellerBrand && normalizedProductBrand === normalizedSellerBrand) {
      if (sellerProfileLogo) {
        return sellerProfileLogo;
      }
    }

    if (brandLogo) {
      return brandLogo;
    }

    return null;
  }, [brandLogo, product.data.brand, sellerName, sellerProfileLogo]);

  const validateVariantSelection = useCallback(() => {
    if (!product.data.variants || product.data.variants.length === 0) return { isValid: true };

    const hasColorVariants = product.data.variants.some(v =>
      (Array.isArray(v.color) && v.color.length > 0) ||
      (typeof v.color === 'string' && v.color.trim() !== '')
    );

    if (hasColorVariants && !variantState.selected?.color) {
      return { isValid: false, message: "Please select a color for this product." };
    }

    const hasSizeVariants = product.data.variants.some(v =>
      (Array.isArray(v.size) && v.size.length > 0) ||
      (typeof v.size === 'string' && v.size.trim() !== '')
    );

    if (hasSizeVariants && !variantState.selected?.size) {
      return { isValid: false, message: "Please select a size for this product." };
    }

    const hasInnerSlugVariants = product.data.variants.some(v => v.innerSlug);
    if (hasInnerSlugVariants && !variantState.innerSlug) {
      return { isValid: false, message: "Please select a variant option." };
    }

    return { isValid: true };
  }, [product.data.variants, variantState.selected, variantState.innerSlug]);

  const allImages = useMemo(() => {
    const mainImages = product.data.productImages || [];
    const variantImages = variantState.selected?.images || firstVariantCandidate?.images || dynamicProductDetails.images || [];

    if (variantImages.length > 0) {
      return [...new Set([...variantImages, ...mainImages])];
    }
    return mainImages;
  }, [product.data.productImages, variantState.selected?.images, firstVariantCandidate?.images, dynamicProductDetails.images]);

  const currentPrice = useMemo(() =>
    appliedCoupon ? appliedCoupon.discountedPrice : dynamicProductDetails.finalPrice,
    [appliedCoupon, dynamicProductDetails.finalPrice]
  );
  // Prices are stored and shown GST-exclusive ("₹X + N% GST"); page, schema, title and feeds all use the same ex-GST price.
  const gstRate = getGstRate(product.data);
  const currentStock = useMemo(() => dynamicProductDetails.stockQuantity, [dynamicProductDetails.stockQuantity]);

  const isQuarantinedOrQuote = Boolean(product.data.priceNeedsReview || product.data.isPriceOnRequest);

  const rawProductSlug = (product.data as any).urlSlug || (typeof product.data.slug === 'object' ? (product.data.slug as any)?.slug : product.data.slug);
  const fullProductPath = `/product/${rawProductSlug || product.data._id}`;
  const fullProductUrl = `https://www.optimaconnect.in${fullProductPath}`;

  const whatsappInquiryMessage = useMemo(() => {
    return [
      `*Hello Optima Connect, I want to inquire about this product:*`,
      ``,
      `📦 *Product:* ${product.data.name?.replace(/[<>"'&]/g, '') || 'Product'}`,
      `🏷️ *Status:* Price on Request / RFQ`,
      product.data.brand ? `🏢 *Brand:* ${product.data.brand.replace(/[<>"'&]/g, '')}` : '',
      product.data.category ? `📁 *Category:* ${product.data.category.replace(/[<>"'&]/g, '')}` : '',
      ``,
      `🔗 *Product Link:* ${fullProductUrl}`
    ].filter(Boolean).join('\n');
  }, [product.data.name, product.data.brand, product.data.category, fullProductUrl]);

  const whatsappInquiryUrl = useMemo(() => buildWhatsAppUrl(whatsappInquiryMessage), [whatsappInquiryMessage]);

  const handleInnerSlugChange = useCallback((innerSlug: string) => {
    setUiState(prev => ({ ...prev, isLoadingVariant: true }));

    if (product.data.variants) {
      const filteredVariants = product.data.variants.filter(v => v.innerSlug === innerSlug);
      const availableSubSlugs = [...new Set(filteredVariants.map(v => v.innerSubSlug).filter(Boolean))] as string[];

      setVariantState(prev => ({
        ...prev,
        innerSlug,
        innerSubSlug: availableSubSlugs.length > 0 ? availableSubSlugs[0] : ''
      }));
    }

    setTimeout(() => setUiState(prev => ({ ...prev, isLoadingVariant: false })), 300);
  }, [product.data.variants]);

  const handleInnerSubSlugChange = useCallback((innerSubSlug: string) => {
    setUiState(prev => ({ ...prev, isLoadingVariant: true }));
    setVariantState(prev => ({ ...prev, innerSubSlug }));
    setTimeout(() => setUiState(prev => ({ ...prev, isLoadingVariant: false })), 300);
  }, []);

  useEffect(() => {
    const viewedProducts = safeJsonParse(localStorage.getItem('recentlyViewed') || '[]');
    const productData = {
      _id: product.data._id,
      urlSlug: (product.data as any).urlSlug || (typeof (product.data as any).slug === 'string' ? (product.data as any).slug : undefined),
      name: product.data.name,
      price: product.data.price,
      image: product.data.productImages?.[0],
      viewedAt: new Date().toISOString()
    };

    const filtered = viewedProducts.filter((p: any) => p._id !== product.data._id);
    filtered.unshift(productData);

    try {
      localStorage.setItem('recentlyViewed', JSON.stringify(filtered.slice(0, 10)));
    } catch (error) {
    }
  }, [product.data._id, safeJsonParse]);

  const updateProductDetails = useCallback((variant: Variant) => {
    const mainSpecs = product.data.specifications || [];
    const variantSpecs = variant.specification || variant.specifications || [];
    const combinedSpecs = [...mainSpecs, ...variantSpecs];

    const variantBasePrice = (variant as any).baseprice || variant.basePrice || variant.price || product.data.price;
    const variantFinalPrice = calculateFinalPrice(
      variantBasePrice,
      undefined,
      variant.discount ?? product.data.discountPercentage,
      (variant as any).finalprice || variant.finalPrice
    );

    const variantImages = variant.images && variant.images.length > 0 ? variant.images : product.data.productImages;

    setDynamicProductDetails({
      sku: variant.sku || `product-#${Math.random().toString(36).substr(2, 6)}-${variant.innerSlug ?? 'default'}`,
      size: variant.size ?? 'One Size',
      color: variant.color ?? '#000000',
      stockQuantity: variant.stock ?? product.data.stockQuantity,
      basePrice: variantBasePrice,
      discount: variant.discount ?? 0,
      finalPrice: variantFinalPrice,
      weight: variant.weight ?? product.data.weight ?? 0,
      images: variantImages,
      description: variant.variantDescription ??
        (variant.specification && variant.specification.length > 0
          ? `${product.data.description} - ${variant.innerSlug?.toUpperCase() ?? ''} ${variant.innerSubSlug?.toUpperCase() ?? ''} variant with ${variant.specification.map(spec => spec.value).join(', ')}.`
          : product.data.description),
      longDescription: product.data.longDescription || '',
      specifications: combinedSpecs
    });
  }, [product.data]);

  const handleVariantChange = useCallback((type: string, value: string) => {
    const updatedVariant = { ...variantState.selected, [type]: value };
    const matchedVariant = product.data.variants?.find((variant) => {
      const matchColor = updatedVariant.color ? variant.color === updatedVariant.color : true;
      const matchSize = updatedVariant.size ? variant.size === updatedVariant.size : true;
      return matchColor && matchSize;
    });

    if (matchedVariant) {
      setVariantState(prev => ({
        ...prev,
        selected: updatedVariant,
        price: ((matchedVariant as any).finalprice || matchedVariant.finalPrice || matchedVariant.price) ?? null,
        stock: matchedVariant.stock ?? null
      }));
    } else {
      setVariantState(prev => ({ ...prev, selected: updatedVariant, price: null, stock: null }));
    }
  }, [variantState.selected, product.data.variants]);

  useEffect(() => {
    if (!authUser || !hasAuthSession()) return;

    const timer = setTimeout(async () => {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL;
      if (!baseUrl || !validateApiUrl(baseUrl)) return;

      try {
        const wishlistRes = await axios.get(
          `${baseUrl}/wishlist/check/${encodeURIComponent(product.data._id)}`,
          { withCredentials: true }
        );
        setUiState(prev => ({ ...prev, isWishlisted: wishlistRes.data?.isWishlisted || false }));
      } catch (error) {
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [product.data._id, authUser]);

  const handleWishlistToggle = useCallback(async () => {
    try {
      if (!authUser) {
        toast.error('Please log in to add to wishlist');
        return;
      }

      const baseUrl = process.env.NEXT_PUBLIC_API_URL;
      if (!baseUrl || !validateApiUrl(baseUrl)) {
        toast.error('Service unavailable');
        return;
      }

      const wasWishlisted = uiState.isWishlisted;
      const url = wasWishlisted ? 'remove' : 'add';

      setUiState(prev => ({ ...prev, isWishlisted: !wasWishlisted }));

      try {
        await axios.post(
          `${baseUrl}/wishlist/${url}`,
          { productId: product.data._id },
          { withCredentials: true }
        );
        toast.success(wasWishlisted ? 'Removed from wishlist' : 'Added to wishlist');
      } catch (error) {
        setUiState(prev => ({ ...prev, isWishlisted: wasWishlisted }));
        toast.error('Error updating wishlist');
      }
    } catch (error) {
      toast.error('Error updating wishlist');
    }
  }, [uiState.isWishlisted, product.data._id]);

  const handleShare = useCallback(async (platform: string) => {
    const url = window.location.href;
    const text = `Check out ${product.data.name}`;

    const shareUrls = {
      whatsapp: `https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
      twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`
    };

    if (platform === 'copy') {
      navigator.clipboard.writeText(url);
      toast.success('Link copied to clipboard!');
    } else if (shareUrls[platform as keyof typeof shareUrls]) {
      window.open(shareUrls[platform as keyof typeof shareUrls]);
    }
    setUiState(prev => ({ ...prev, showShareModal: false }));
  }, [product.data.name]);

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <HiStar
        key={i}
        className={`w-4 h-4 ${i < Math.floor(rating) ? 'text-amber-600' : 'text-gray-300'}`}
        fill="currentColor"
      />
    ));
  };

  const handleStockAlert = useCallback(async () => {
    if (!userEmail) {
      toast.error('Please enter your email');
      return;
    }

    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL;
      if (!baseUrl || !validateApiUrl(baseUrl)) {
        toast.error('Service unavailable');
        return;
      }

      await axios.post(`${baseUrl}/products/stock-alert`, {
        productId: product.data._id,
        email: userEmail,
        productName: product.data.name
      });

      toast.success('You will be notified when this item is back in stock!');
      setUiState(prev => ({ ...prev, showStockAlert: false }));
      setUserEmail('');
    } catch (error) {
      toast.error('Error setting up stock alert');
    }
  }, [userEmail, product.data._id, product.data.name]);

  const handleAddToCompare = useCallback(() => {
    const compareList = safeJsonParse(localStorage.getItem('compareList') || '[]');
    const productData = {
      _id: product.data._id,
      name: product.data.name,
      price: product.data.price,
      image: product.data.productImages[0],
      rating: product.data.rating,
      brand: product.data.brand
    };

    if (compareList.find((p: any) => p._id === product.data._id)) {
      toast.error('Product already in comparison list');
      return;
    }

    if (compareList.length >= 4) {
      toast.error('You can compare maximum 4 products');
      return;
    }

    compareList.push(productData);
    try {
      localStorage.setItem('compareList', JSON.stringify(compareList));
      setUiState(prev => ({ ...prev, isComparing: true }));
      toast.success('Added to comparison list');
    } catch (error) {
      toast.error('Error adding to comparison list');
    }
  }, [product.data, safeJsonParse]);

  const handleAddToCart = useCallback(() => {
    if (uiState.isCartLoading) return;
    setUiState(prev => ({ ...prev, isCartLoading: true }));

    const auth = getUserAndTokenForCart();

    const validation = validateVariantSelection();
    if (!validation.isValid) {
      toast.error(validation.message!);
      setUiState(prev => ({ ...prev, isCartLoading: false }));
      return;
    }

    const cart = safeJsonParse(localStorage.getItem("cart") || "[]");
    const selectedColor = variantState.selected?.color || dynamicProductDetails.color;
    const selectedSize = variantState.selected?.size || dynamicProductDetails.size;

    const createVariantKey = (productId: string, userId: string, color: string, size: string, innerSlug: string, innerSubSlug: string) => {
      return `${productId}-${userId}-${color || 'no-color'}-${size || 'no-size'}-${innerSlug || 'no-slug'}-${innerSubSlug || 'no-subslug'}`;
    };

    const currentVariantKey = createVariantKey(
      product.data._id,
      auth.user?._id || '',
      selectedColor,
      selectedSize,
      variantState.innerSlug,
      variantState.innerSubSlug
    );

    const existingCartItem = cart.find((item: any) => {
      const itemVariantKey = createVariantKey(
        item.productId,
        item.userId,
        item.color,
        item.size,
        item.innerSlug,
        item.innerSubSlug
      );
      return itemVariantKey === currentVariantKey;
    });

    if (existingCartItem) {
      toast.error("This product with selected variant is already in your cart.");
      setUiState(prev => ({ ...prev, isCartLoading: false }));
      return;
    }

    const basePrice = dynamicProductDetails.basePrice ?? product.data.price;
    const discountedPrice = calculateFinalPrice(
      basePrice,
      undefined,
      variantState.selected?.discount ?? product.data.discountPercentage,
      variantState.price ?? dynamicProductDetails.finalPrice ?? product.data.discountPrice
    );
    const finalPrice = appliedCoupon ? appliedCoupon.discountedPrice : discountedPrice;
    const stockQuantityToUse = variantState.stock ?? product.data.stockQuantity;

    const cartItem = {
      userId: auth.user._id,
      productId: product.data._id,
      quantity: cartQuantity,
      name: product.data.name,
      price: finalPrice,
      originalPrice: basePrice,
      couponCode: appliedCoupon?.code || null,
      couponDiscount: appliedCoupon ? basePrice - appliedCoupon.discountedPrice : 0,
      sellerEmail: product?.data?.sellerEmail,
      sellerName: product?.data?.sellerName,
      stockQuantity: stockQuantityToUse,
      productImages: dynamicProductDetails.images,
      color: selectedColor,
      size: selectedSize,
      sku: dynamicProductDetails.sku,
      innerSlug: variantState.innerSlug,
      innerSubSlug: variantState.innerSubSlug,
    };

    cart.push(cartItem);
    try {
      localStorage.setItem("cart", JSON.stringify(cart));
      window.dispatchEvent(new Event("cartUpdated"));
      setStockQuantity(prev => prev - cartQuantity);
      toast.success("Added to cart!");

      trackAddToCart({
        productId: product.data._id,
        name: product.data.name,
        price: finalPrice,
        quantity: cartQuantity,
        color: selectedColor,
        size: selectedSize,
        category: product.data.category,
        brand: product.data.brand,
        totalCartItems: cart.length,
      });
      if (auth.token || authUser) {
        const token = typeof window !== 'undefined' ? localStorage.getItem("token") : null;
        axios.post(
          `${process.env.NEXT_PUBLIC_API_URL}/cart-activity/ping`,
          {},
          {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
            withCredentials: true,
          }
        ).catch(() => {});
      }
    } catch (error) {
      toast.error('Error saving to cart');
    }
    setUiState(prev => ({ ...prev, isCartLoading: false }));
  }, [uiState.isCartLoading, getUserAndTokenForCart, validateVariantSelection, safeJsonParse, product.data, dynamicProductDetails, variantState, cartQuantity]);

  const handleBuyNow = useCallback(() => {
    if (uiState.isBuyNowLoading) return;
    setUiState(prev => ({ ...prev, isBuyNowLoading: true }));

    const auth = getUserAndTokenForCart();

    const validation = validateVariantSelection();
    if (!validation.isValid) {
      toast.error(validation.message!);
      setUiState(prev => ({ ...prev, isBuyNowLoading: false }));
      return;
    }

    const basePrice = dynamicProductDetails.basePrice ?? product.data.price;
    const discountedPrice = calculateFinalPrice(
      basePrice,
      undefined,
      variantState.selected?.discount ?? product.data.discountPercentage,
      variantState.price ?? dynamicProductDetails.finalPrice ?? product.data.discountPrice
    );
    const finalPrice = appliedCoupon ? appliedCoupon.discountedPrice : discountedPrice;
    const stockToUse = variantState.stock ?? product.data.stockQuantity;
    const selectedColor = variantState.selected?.color || dynamicProductDetails.color;
    const selectedSize = variantState.selected?.size || dynamicProductDetails.size;

    const cartItem = {
      userId: auth.user._id,
      productId: product.data._id,
      quantity: cartQuantity,
      name: product.data.name,
      price: finalPrice,
      originalPrice: basePrice,
      couponCode: appliedCoupon?.code || null,
      couponDiscount: appliedCoupon ? basePrice - appliedCoupon.discountedPrice : 0,
      sellerEmail: product?.data?.sellerEmail,
      sellerName: product?.data?.sellerName,
      stockQuantity: stockToUse,
      productImages: dynamicProductDetails.images,
      color: selectedColor,
      size: selectedSize,
      sku: dynamicProductDetails.sku,
      innerSlug: variantState.innerSlug,
      innerSubSlug: variantState.innerSubSlug,
    };

    const cart = safeJsonParse(localStorage.getItem("cart") || "[]");

    const createVariantKey = (productId: string, userId: string, color: string, size: string, innerSlug: string, innerSubSlug: string) => {
      return `${productId}-${userId}-${color || 'no-color'}-${size || 'no-size'}-${innerSlug || 'no-slug'}-${innerSubSlug || 'no-subslug'}`;
    };

    const currentVariantKey = createVariantKey(
      product.data._id,
      auth.user?._id || '',
      selectedColor,
      selectedSize,
      variantState.innerSlug,
      variantState.innerSubSlug
    );

    const existingCartItem = cart.find((item: any) => {
      const itemVariantKey = createVariantKey(
        item.productId,
        item.userId,
        item.color,
        item.size,
        item.innerSlug,
        item.innerSubSlug
      );
      return itemVariantKey === currentVariantKey;
    });

    if (!existingCartItem) {
      cart.push(cartItem);
      try {
        localStorage.setItem("cart", JSON.stringify(cart));
        window.dispatchEvent(new Event("cartUpdated"));
        setStockQuantity(prev => prev - cartQuantity);
        toast.success("Added to cart!");
      } catch (error) {
        toast.error('Error saving to cart');
        setUiState(prev => ({ ...prev, isBuyNowLoading: false }));
        return;
      }
    }

    router.push("/cart/checkout");
  }, [uiState.isBuyNowLoading, getUserAndTokenForCart, validateVariantSelection, variantState, cartQuantity, product.data, dynamicProductDetails, safeJsonParse, router]);

  return (
    <>
      {uiState.isLoading ? (
        <ProductDetailsSkeleton></ProductDetailsSkeleton>
      ) : (
        <main className="pb-24 sm:pb-8">
          <div className="min-h-screen bg-gradient-to-br from-[#f8fafc] to-[#e2e8f0] pt-3 mt-1 flex flex-col gap-6 px-4 sm:px-6 lg:px-12 w-full">
            <div className="flex flex-col lg:flex-row gap-6">
              <div className="w-full lg:w-1/2 flex flex-col">
                <ProductGallery
                  productName={product.data.name}
                  brand={product.data.brand}
                  category={product.data.category}
                  allImages={allImages}
                  selectedImage={selectedImage}
                  onSelectImage={setSelectedImage}
                  productImages={product.data.productImages}
                />
                <div className="hidden lg:block">
                  <ProductInfoCard
                    description={dynamicProductDetails.description || product.data.description}
                    longDescription={product.data.longDescription || dynamicProductDetails.longDescription}
                    brand={product.data.brand}
                    materials={product.data.materials}
                    warranty={product.data.warranty}
                    tags={product.data.tags}
                    addedBy={product.data.addedBy}
                    sellerName={product.data.sellerName}
                    type={product.data.type}
                    freeShipping={product.data.freeShipping}
                    weight={dynamicProductDetails.weight}
                    dimensions={product.data.dimensions}
                    returnPolicy={product.data.returnPolicy}
                    packingStandard={product.data.packingStandard}
                  />
                </div>
              </div>

              <div className="w-full lg:w-1/2">
                <div className="flex flex-col gap-3.5">
                  <div id="pdp-lcp-container">
                    <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 leading-tight">
                      {composedName || product.data.name}
                    </h1>
                  </div>


                  <div className="flex flex-row flex-wrap justify-between items-center gap-4 text-sm text-gray-600">
                    <span className="font-medium py-2 inline-flex items-center min-h-[44px]">Sold by Optima Connect</span>
                    {product.data.brand && displayBrandLogo && (
                      <Image
                        src={getOptimizedImageUrl(displayBrandLogo, "400")}
                        alt={getBrandAltText(product.data.brand, 'logo')}
                        title={getBrandImageTitle(product.data.brand, 'logo')}
                        width={128}
                        height={32}
                        quality={65}
                        className="w-32 h-8 object-contain shrink-0"
                      />
                    )}
                  </div>

                  {((product.data.averageRating || product.data.rating || 0) > 0 && (product.data.totalReviews || 0) > 0) && (
                    <div className="flex items-center gap-2">
                      <div className="flex items-center">
                        {renderStars(product.data.averageRating || product.data.rating || 0)}
                      </div>
                      <span className="text-sm text-gray-600">
                        {(product.data.averageRating || product.data.rating || 0).toFixed(1)} ({product.data.totalReviews} reviews)
                      </span>
                    </div>
                  )}
                  <div className="space-y-3">
                    {isQuarantinedOrQuote ? (
                      <div className="bg-amber-50/90 border border-amber-300 rounded-xl p-4 sm:p-5 shadow-xs">
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xl">🏷️</span>
                            <span className="text-xl sm:text-2xl font-extrabold text-amber-950 tracking-tight">
                              Price on request
                            </span>
                          </div>
                          <button
                            onClick={handleWishlistToggle}
                            className="w-10 h-10 flex items-center justify-center p-2 rounded-full border border-amber-300/80 bg-white hover:bg-amber-100 transition-colors shrink-0"
                            aria-label={uiState.isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                          >
                            {uiState.isWishlisted ? (
                              <HiHeart className="w-5 h-5 text-red-500" />
                            ) : (
                              <HiOutlineHeart className="w-5 h-5 text-gray-600" />
                            )}
                          </button>
                        </div>
                        <p className="text-xs sm:text-sm text-amber-950/80 mb-3.5 leading-relaxed">
                          Call <strong className="font-semibold text-gray-950">{SUPPORT_PHONE_FORMATTED}</strong> or WhatsApp us for verified institutional pricing, official GST quotation, and bulk project availability.
                        </p>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <a
                            href={`tel:${SUPPORT_PHONE_NUMBER}`}
                            className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-900 hover:bg-black text-white text-xs sm:text-sm font-semibold rounded-lg shadow-sm transition-colors"
                          >
                            <HiPhone className="w-4 h-4 text-emerald-400" />
                            <span>Call {SUPPORT_PHONE_FORMATTED}</span>
                          </a>
                          <a
                            href={whatsappInquiryUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold rounded-lg shadow-sm transition-colors"
                          >
                            <FaWhatsapp className="w-4 h-4" />
                            <span>WhatsApp</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              trackLeadEvent("quote_submit", {
                                source: "product_price_on_request",
                                item_name: product.data.name,
                              });
                              setShowInquiryForm(true);
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-orange-50 text-orange-950 text-xs sm:text-sm font-semibold rounded-lg border border-orange-300 transition-colors cursor-pointer"
                          >
                            <span>Request Quote</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-row items-start justify-between gap-2">
                        <div className="space-y-1.5 flex-1 min-w-0">
                          {/* Top Line: MRP & Discount Badge */}
                          {dynamicProductDetails.basePrice > currentPrice &&
                            Math.round(((dynamicProductDetails.basePrice - currentPrice) / dynamicProductDetails.basePrice) * 100) <= MAX_DISPLAY_DISCOUNT_PCT && (
                            <div className="flex items-center gap-2">
                              <span className="text-xs sm:text-sm text-gray-500 line-through">
                                MRP: ₹{formatPrice(dynamicProductDetails.basePrice)}
                              </span>
                              <span className="text-xs sm:text-sm font-bold text-[#15803d] bg-green-50 border border-green-200/90 px-2.5 py-0.5 rounded-full tracking-wide">
                                {Math.round(((dynamicProductDetails.basePrice - currentPrice) / dynamicProductDetails.basePrice) * 100)}% OFF
                              </span>
                            </div>
                          )}

                          {/* Main Line: Selling Price (ex-GST), GST Badge & Stock Status */}
                          <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap pt-0.5">
                            <span className="text-2xl sm:text-3xl font-extrabold text-accent-orange-dark tracking-tight">
                              ₹{formatPrice(currentPrice)}
                            </span>
                            <span
                              id="product-gst-badge"
                              className="text-xs sm:text-sm font-semibold text-slate-700 bg-slate-100 border border-slate-200/90 px-2 py-0.5 rounded-md"
                            >
                              + {gstRate}% GST
                            </span>
                            <div className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium px-2.5 py-0.5 rounded-full border ${
                              currentStock > 0
                                ? 'text-emerald-700 bg-emerald-50 border-emerald-200/80'
                                : 'text-red-700 bg-red-50 border-red-200/80'
                            }`}>
                              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${currentStock > 0 ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
                              {currentStock > 0 ? (
                                <span>{currentStock} in stock</span>
                              ) : (
                                <span>Out of stock</span>
                              )}
                              {currentStock <= (product.data.lowStockThreshold || 10) && currentStock > 0 && (
                                <span className="text-accent-orange-dark font-semibold ml-1">(Low Stock!)</span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center pt-1 shrink-0">
                          <button
                            onClick={handleWishlistToggle}
                            className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center p-2 rounded-full border border-gray-300 hover:bg-gray-50 transition-colors"
                            aria-label={uiState.isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                          >
                            {uiState.isWishlisted ? (
                              <HiHeart className="w-5 h-5 sm:w-6 sm:h-6 text-red-500" />
                            ) : (
                              <HiOutlineHeart className="w-5 h-5 sm:w-6 sm:h-6 text-gray-600" />
                            )}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* B2B Trust & GST Badge */}
                    <div className="flex flex-wrap items-center gap-2 text-xs py-2 px-3 bg-blue-50/90 border border-blue-200/80 rounded-lg text-blue-900 shadow-sm">
                      <span className="font-semibold flex items-center gap-1.5 text-blue-800">
                        <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
                        100% Tax-Deductible GST Invoice
                      </span>
                      <span className="text-gray-300 hidden sm:inline">•</span>
                      <span className="text-gray-700">Official Brand Warranty</span>
                      <span className="text-gray-300 hidden sm:inline">•</span>
                      <span className="text-gray-700">Pan-India Dispatch (NCR 24–48h | 100+ Hubs 3–5d)</span>
                    </div>

                  </div>

                  {topProductDescription && (
                    <div className="space-y-2 text-xs sm:text-sm leading-relaxed">
                      {topProductDescription.text && (
                        <p className="text-slate-700 font-normal">
                          {topProductDescription.text}
                        </p>
                      )}
                      {topProductDescription.specs && (
                        <p className="text-slate-800 font-medium text-xs sm:text-[13px] bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200/70 inline-block w-full">
                          {topProductDescription.specs}
                        </p>
                      )}
                    </div>
                  )}

                  <ProductSpecifications
                    specifications={dynamicProductDetails.specifications && dynamicProductDetails.specifications.length > 0 ? dynamicProductDetails.specifications : product.data.specifications}
                    description={dynamicProductDetails.description || product.data.description}
                  />

                  {/* Mobile View: Product Information directly below Product Specifications */}
                  <div className="lg:hidden">
                    <ProductInfoCard
                      description={dynamicProductDetails.description || product.data.description}
                      longDescription={product.data.longDescription || dynamicProductDetails.longDescription}
                      brand={product.data.brand}
                      materials={product.data.materials}
                      warranty={product.data.warranty}
                      tags={product.data.tags}
                      addedBy={product.data.addedBy}
                      sellerName={product.data.sellerName}
                      type={product.data.type}
                      freeShipping={product.data.freeShipping}
                      weight={dynamicProductDetails.weight}
                      dimensions={product.data.dimensions}
                      returnPolicy={product.data.returnPolicy}
                      packingStandard={product.data.packingStandard}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <span className="font-semibold text-gray-700">Quantity:</span>
                      <div className="flex items-center border border-gray-300 rounded-lg">
                        <button
                          onClick={() => setCartQuantity(Math.max(stepQuantity, cartQuantity - stepQuantity))}
                          className="p-2 hover:bg-gray-100 transition-colors"
                          disabled={cartQuantity <= stepQuantity}
                          aria-label="Decrease quantity"
                        >
                          <HiMinus className="w-4 h-4" />
                        </button>
                        <span className="px-4 py-2 min-w-[60px] text-center">{cartQuantity}</span>
                        <button
                          onClick={() => setCartQuantity(Math.min(currentStock, cartQuantity + stepQuantity))}
                          className="p-2 hover:bg-gray-100 transition-colors"
                          disabled={cartQuantity + stepQuantity > currentStock}
                          aria-label="Increase quantity"
                        >
                          <HiPlus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setUiState(prev => ({ ...prev, showShareModal: true }))}
                        className="p-2 rounded-full border border-gray-300 hover:bg-gray-50 transition-colors"
                        aria-label="Share product"
                      >
                        <HiShare className="w-5 h-5 sm:w-6 sm:h-6 text-gray-600" />
                      </button>
                      <button
                        onClick={handleAddToCompare}
                        className="px-2 py-1 sm:px-3 sm:py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-xs sm:text-sm"
                      >
                        Compare
                      </button>
                    </div>
                  </div>

                  {product.data.variants &&
                    (product.data.variants.some((v) => v.color) ||
                      product.data.variants.some((v) => v.size)) ? (
                    <div className="space-y-3">
                      <h2 className="text-lg font-bold">
                        Select Variants
                      </h2>

                      {product.data.variants && product.data.variants.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {product.data.variants && [...new Set(product.data.variants.map(v => v.innerSlug).filter(Boolean))].length > 0 && (
                            <div>
                              <label className="block text-sm font-bold text-gray-800 mb-1">
                                {product.data.slug?.name ? product.data.slug.name.charAt(0).toUpperCase() + product.data.slug.name.slice(1) : 'Slug'}
                              </label>
                              <select
                                className="w-full p-2 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                value={variantState.innerSlug}
                                onChange={(e) => handleInnerSlugChange(e.target.value)}
                              >
                                <option value="">Select Slug</option>
                                {[...new Set(product.data.variants.map(v => v.innerSlug).filter(Boolean))].map((innerSlug, index) => (
                                  <option key={index} value={innerSlug}>
                                    {innerSlug}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}

                          {variantState.innerSlug && product.data.variants && (() => {
                            const availableSubSlugs = [...new Set(product.data.variants.filter(v => v.innerSlug === variantState.innerSlug).map(v => v.innerSubSlug).filter(Boolean))] as string[];
                            return availableSubSlugs.length > 0 && (
                              <div>
                                <label className="block text-sm font-bold text-gray-800 mb-1">
                                  {product.data.subSlug?.name ? product.data.subSlug.name.charAt(0).toUpperCase() + product.data.subSlug.name.slice(1) : 'SubSlug'}
                                </label>
                                <select
                                  className="w-full p-2 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                  value={variantState.innerSubSlug}
                                  onChange={(e) => handleInnerSubSlugChange(e.target.value)}
                                >
                                  {availableSubSlugs.map((innerSubSlug, index) => (
                                    <option key={index} value={innerSubSlug}>
                                      {innerSubSlug}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            );
                          })()}
                        </div>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {product.data.variants && (() => {
                          const availableVariants = variantState.innerSlug
                            ? product.data.variants.filter(v => v.innerSlug === variantState.innerSlug && (!variantState.innerSubSlug || v.innerSubSlug === variantState.innerSubSlug))
                            : product.data.variants;

                          const allColors = new Set<string>();
                          availableVariants.forEach(variant => {
                            if (Array.isArray(variant.color)) {
                              variant.color.forEach(color => color && allColors.add(color));
                            } else if (variant.color) {
                              allColors.add(variant.color);
                            }
                          });

                          return allColors.size > 0 && (
                            <div>
                              <h3 className="font-semibold mb-2 text-gray-800 text-sm">Color</h3>
                              <div className="flex flex-wrap gap-2">
                                {Array.from(allColors).map((color, index) => (
                                  <label
                                    key={index}
                                    className={`cursor-pointer w-8 h-8 border rounded-full transition-all ${variantState.selected?.color === color
                                      ? "border-orange-600 ring-2 ring-orange-500"
                                      : "border-gray-300 hover:ring-1 hover:ring-orange-200"
                                      }`}
                                    style={{ backgroundColor: color }}
                                    onClick={() => handleVariantChange("color", color)}
                                  />
                                ))}
                              </div>
                            </div>
                          );
                        })()}

                        {product.data.variants && (() => {
                          const availableVariants = variantState.innerSlug
                            ? product.data.variants.filter(v => v.innerSlug === variantState.innerSlug && (!variantState.innerSubSlug || v.innerSubSlug === variantState.innerSubSlug))
                            : product.data.variants;

                          const allSizes = new Set<string>();
                          availableVariants.forEach(variant => {
                            if (Array.isArray(variant.size)) {
                              variant.size.forEach(size => size && allSizes.add(size));
                            } else if (variant.size) {
                              allSizes.add(variant.size);
                            }
                          });

                          return allSizes.size > 0 && (
                            <div>
                              <h3 className="font-semibold mb-2 text-gray-800 text-sm">Size</h3>
                              <div className="flex flex-wrap gap-2">
                                {Array.from(allSizes).map((size, index) => (
                                  <label
                                    key={index}
                                    className={`cursor-pointer px-3 py-1 border rounded transition-all ${variantState.selected?.size === size
                                      ? "bg-orange-700 text-white border-orange-700"
                                      : "border-gray-300 hover:bg-orange-100"
                                      }`}
                                    onClick={() => handleVariantChange("size", size)}
                                  >
                                    {size}
                                  </label>
                                ))}
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  ) : null}

                  {currentStock === 0 && (
                    <div className="mt-4 p-4 bg-amber-50/80 border border-amber-200 rounded-xl">
                      <p className="text-amber-900 font-semibold mb-1 text-sm">This item is currently out of stock online</p>
                      <p className="text-xs text-amber-800 mb-3 leading-relaxed">
                        Need this model urgently for your plant or workshop? Request a direct sourcing quote via WhatsApp.
                      </p>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <a
                          href={`https://wa.me/919818230418?text=${encodeURIComponent(`Hi Optima Connect, ${product.data.name} is currently out of stock online. Can you source this for me?`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-colors shadow-xs"
                        >
                          <span>💬 Request Quote on WhatsApp</span>
                        </a>
                        <button
                          onClick={() => setUiState(prev => ({ ...prev, showStockAlert: true }))}
                          className="px-3.5 py-2 border border-gray-300 hover:border-gray-400 bg-white text-gray-800 rounded-lg font-medium text-xs sm:text-sm transition-colors"
                        >
                          Notify When Available
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="pt-2">
                    {isQuarantinedOrQuote ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            trackLeadEvent("quote_submit", {
                              source: "product_action_quote",
                              item_name: product.data.name,
                            });
                            setShowInquiryForm(true);
                          }}
                          className="w-full py-3.5 bg-orange-700 hover:bg-orange-800 text-white font-bold text-base rounded-xl transition-all duration-300 shadow-md shadow-orange-700/20 flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <span>Request Quotation</span>
                        </button>
                        <a
                          href={whatsappInquiryUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full py-3.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-base rounded-xl transition-all duration-300 shadow-md shadow-emerald-700/20 flex items-center justify-center gap-2"
                        >
                          <FaWhatsapp className="text-xl" />
                          <span>WhatsApp Enquiry</span>
                        </a>
                      </div>
                    ) : product.data.type === "affiliate" ? (
                      <a
                        href={product.data.affiliateLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-3.5 bg-green-700 text-white text-center font-bold text-base rounded-xl transition-all duration-300 hover:bg-green-800 shadow-md shadow-green-600/20 flex items-center justify-center gap-2"
                      >
                        <HiLightningBolt className="text-xl" />
                        <span>Buy Now</span>
                      </a>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          onClick={handleAddToCart}
                          disabled={uiState.isCartLoading || currentStock <= 0}
                          className={`w-full py-3.5 bg-[#c2410c] text-white font-bold text-base rounded-xl transition-all duration-300 shadow-md shadow-orange-700/20 flex items-center justify-center gap-2 ${
                            uiState.isCartLoading || currentStock <= 0
                              ? "opacity-50 cursor-not-allowed"
                              : "hover:bg-[#9a3412] active:scale-[0.99]"
                          }`}
                        >
                          <HiShoppingCart className="text-xl" />
                          <span>{uiState.isCartLoading ? "Adding..." : "Add to Cart"}</span>
                        </button>

                        <button
                          onClick={handleBuyNow}
                          disabled={uiState.isBuyNowLoading || currentStock <= 0}
                          className={`w-full py-3.5 bg-green-700 text-white font-bold text-base rounded-xl transition-all duration-300 shadow-md shadow-green-700/20 flex items-center justify-center gap-2 ${
                            uiState.isBuyNowLoading || currentStock <= 0
                              ? "opacity-50 cursor-not-allowed"
                              : "hover:bg-green-800 active:scale-[0.99]"
                          }`}
                        >
                          <HiLightningBolt className="text-xl" />
                          <span>{uiState.isBuyNowLoading ? "Processing..." : "Buy Now"}</span>
                        </button>
                      </div>
                    )}

                    {product.data.type !== "affiliate" && (
                      <div className="mt-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            trackLeadEvent("quote_submit", {
                              source: "product_bulk_quote_button",
                              item_name: product.data.name,
                            });
                            setShowInquiryForm(true);
                          }}
                          className="w-full py-2.5 px-4 bg-orange-50/70 hover:bg-orange-100/90 text-orange-950 font-semibold text-sm rounded-xl border border-dashed border-orange-300 hover:border-orange-500 transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                        >
                          <span className="text-base">🏢</span>
                          <span>Request Bulk Price / GST Quotation</span>
                          <span className="text-[11px] bg-orange-700 text-white font-bold px-2 py-0.5 rounded-full ml-1 uppercase tracking-wide">B2B</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {product?.data?.type === "affiliate" && (
                    <div className="bg-orange-50 border border-orange-200 text-orange-800 px-4 py-3 rounded-lg text-sm mb-4">
                      <strong>Partner Listing:</strong> This product is sold via our affiliate partner. Clicking &ldquo;Buy Now&rdquo; will redirect you to their website to complete your purchase. Platform-level features (like Optima Connect GST invoicing, Optima Connect shipping, and local returns) do not apply to this transaction.
                    </div>
                  )}

                  <AvailableOffers productId={product.data._id} />

                  {product?.data?.type !== "affiliate" && <DeliveryEstimator />}

                  {product.data.videoUrl && (
                    <div className="mt-6">
                      <h2 className="text-lg font-bold mb-3">Product Video</h2>
                      <div className="relative w-full h-64 bg-gray-100 rounded-lg overflow-hidden">
                        <video
                          controls
                          className="w-full h-full object-cover"
                          poster={getOptimizedImageUrl(product.data.productImages[0], "400")}
                        >
                          <source src={product.data.videoUrl} type="video/mp4" />
                          Your browser does not support the video tag.
                        </video>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>




            <div className="cv-auto">
              <TrustIndicators />
            </div>

            <div className="cv-auto">
              {sellerProfileSlot}
            </div>

            {(product?.data?.notes ||
              (Array.isArray(product.data.features) &&
                product.data.features.length > 0)) && (
                <div className="cv-auto text-gray-700 bg-white p-6 border border-gray-200 rounded-lg shadow-sm">
                  <h2 className="text-xl font-bold text-gray-800 mb-6 pb-2 border-b border-b-gray-100">📋 Additional Details & Features</h2>
                  {product?.data?.notes && (
                    <section className="mb-6">
                      <h3 className="text-lg font-semibold text-gray-800 mb-2">
                        📝 Notes
                      </h3>
                      <p className="text-base text-gray-600">
                        {product.data.notes}
                      </p>
                    </section>
                  )}

                  {Array.isArray(product.data.features) &&
                    product.data.features.length > 0 && (
                      <section className="mb-6">
                        <h3 className="text-lg font-semibold text-gray-800 mb-2">
                          🔍 Key Features
                        </h3>
                        <ul className="list-none space-y-2">
                          {product.data.features.map(
                            (feature: string, index: number) => (
                              <li
                                key={index}
                                className="flex items-start text-base text-gray-600"
                              >
                                <span className="mr-2 mt-1 text-green-500">
                                  ✅
                                </span>
                                <span>{feature}</span>
                              </li>
                            )
                          )}
                        </ul>
                      </section>
                    )}
                </div>
              )}

            <div className="cv-auto">
              <FrequentlyBoughtTogether productId={product.data._id} />
            </div>

            <div className="cv-auto">
              {relatedProductsSlot}
            </div>

            <div className="cv-auto">
              <ProductInternalLinks
                category={product.data.category}
                brand={product.data.brand}
                currentProductName={product.data.name}
              />
            </div>

            {dynamicContent?.bottomContent ? (
              <div className="cv-auto bg-white p-6 border border-gray-200 rounded-lg shadow-sm">
                <h2 className="text-xl font-bold text-gray-800 mb-3 pb-2 border-b border-gray-100 flex items-center gap-2">
                  <span>⚡</span> {dynamicContent.bottomTitle || "Product Engineering Guide & Specifications"}
                </h2>
                <div
                  className="dynamic-rich-text text-sm text-gray-700 leading-relaxed mb-6"
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(dynamicContent.bottomContent) }}
                />
                {dynamicContent.faqs && dynamicContent.faqs.length > 0 && (
                  <div className="space-y-4 pt-2 border-t border-gray-100">
                    <h3 className="text-base font-bold text-gray-800">Frequently Asked Questions</h3>
                    {dynamicContent.faqs.map((faq: any) => (
                      <div key={faq.id || faq.question} className="border border-gray-100 rounded-lg p-4 bg-gray-50/50">
                        <h4 className="font-semibold text-gray-900 text-sm mb-1">{faq.question}</h4>
                        <p className="text-sm text-gray-600">{faq.answer}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : isBk999 ? (
              <div className="cv-auto bg-white p-6 border border-gray-200 rounded-lg shadow-sm">
                <h2 className="text-xl font-bold text-gray-800 mb-3 pb-2 border-b border-gray-100 flex items-center gap-2">
                  <span>⚡</span> Bakon BK999 vs BK969: Model Comparison
                </h2>
                <p className="text-sm text-gray-600 mb-4">
                  Choosing between the <strong>Bakon BK999</strong> and <strong>BK969</strong>? The technical comparison below highlights key differences in heating technology, power, and lead-free alloy compatibility for electronics repair and SMT production:
                </p>
                <div className="overflow-x-auto mb-6">
                  <table className="w-full text-sm text-left border border-gray-200">
                    <thead className="bg-gray-50 text-gray-800">
                      <tr>
                        <th className="px-3 py-2 border-b font-semibold">Technical Feature</th>
                        <th className="px-3 py-2 border-b font-semibold text-accent-orange-dark">Bakon BK999 (Current Model)</th>
                        <th className="px-3 py-2 border-b font-semibold text-gray-700">Bakon BK969</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 text-gray-700">
                      <tr>
                        <td className="px-3 py-2 font-medium bg-gray-50/50">Heating Technology</td>
                        <td className="px-3 py-2 font-semibold text-gray-900">High-Frequency Eddy Current Induction</td>
                        <td className="px-3 py-2">Conventional Ceramic Core Element</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 font-medium bg-gray-50/50">Power Output</td>
                        <td className="px-3 py-2 font-semibold text-gray-900">90W (Instantaneous Thermal Recovery)</td>
                        <td className="px-3 py-2">60W Standard</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 font-medium bg-gray-50/50">Solder Compatibility</td>
                        <td className="px-3 py-2 font-semibold text-gray-900">Lead-Free SAC305 & Heavy Copper Ground Planes</td>
                        <td className="px-3 py-2">Standard Lead-Based & Light Wire Joints</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 font-medium bg-gray-50/50">Temperature Stability</td>
                        <td className="px-3 py-2 font-semibold text-gray-900">PID Microprocessor (±2°C Stability)</td>
                        <td className="px-3 py-2">Standard Closed-Loop Control</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 font-medium bg-gray-50/50">Sleep / Standby Mode</td>
                        <td className="px-3 py-2 font-semibold text-gray-900">Intelligent Auto-Sleep & Tip-Life Saver Sensor</td>
                        <td className="px-3 py-2">Manual Switch-Off</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 font-medium bg-gray-50/50">Compatible Tip Series</td>
                        <td className="px-3 py-2 font-semibold text-gray-900">BK200 High-Frequency Tips</td>
                        <td className="px-3 py-2">900M Series Tips</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="space-y-4 pt-2">
                  <h3 className="text-base font-bold text-gray-800">Frequently Asked Questions</h3>
                  <div className="border border-gray-100 rounded-lg p-4 bg-gray-50/50">
                    <h4 className="font-semibold text-gray-900 text-sm mb-1">What is the difference between Bakon BK999 and BK969?</h4>
                    <p className="text-sm text-gray-600">
                      The Bakon BK999 is a 90W high-frequency eddy current lead-free soldering station with rapid thermal recovery, digital calibration, and password temperature lock designed for multi-layer PCBs and heavy ground planes, whereas the BK969 is a 60W standard ceramic heater station suited for general light electronics repair.
                    </p>
                  </div>
                  <div className="border border-gray-100 rounded-lg p-4 bg-gray-50/50">
                    <h4 className="font-semibold text-gray-900 text-sm mb-1">Is the Bakon BK999 suitable for high-density lead-free soldering?</h4>
                    <p className="text-sm text-gray-600">
                      Yes, the BK999 is engineered specifically for lead-free solder alloys like SAC305. Its high-frequency sensor-close-to-tip design delivers instantaneous thermal compensation, preventing cold joints on high-copper PCB layers.
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="cv-auto">
              <ProductQA productId={product.data._id} product={product.data} />
            </div>

            <div className="cv-auto">
              <RecentlyViewed />
            </div>

            {/* Visible Product Key Takeaways & Frequently Asked Questions (AEO & GEO Grounded) */}
            <section className="cv-auto bg-white p-5 sm:p-6 border border-gray-200 rounded-xl shadow-xs" id="product-overview-faqs" aria-label="Product Summary and FAQs">
              <div className="mb-6 p-4 rounded-lg bg-orange-50/60 border border-orange-100">
                <h2 className="text-sm font-bold text-orange-950 uppercase tracking-wider mb-2 flex items-center gap-2">
                  <span className="text-orange-600">⚡</span> Product Overview &amp; Key Takeaway
                </h2>
                <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">
                  The <strong className="text-gray-900 font-semibold">{product.data.name}</strong> is a professional-grade {product.data.category ? product.data.category.toLowerCase() : "industrial"} product manufactured by {product.data.brand || "Optima Connect"}. It is designed specifically for engineers, technicians, industrial buyers, and workshop managers across commercial and manufacturing sectors. {product.data.description ? `Key details: ${cleanProductDescription(product.data.description)}` : `Key use cases include high-performance operation, durability, and reliability for ${product.data.category || "industrial"} applications.`}
                </p>
              </div>

              <div className="border-t border-gray-100 pt-5">
                <h2 className="text-base sm:text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <span className="text-orange-500">💬</span> Frequently Asked Questions
                </h2>

                <div className="space-y-3">
                  <details className="group border border-gray-200/80 rounded-lg p-3.5 bg-gray-50/50 hover:bg-orange-50/20 transition-colors" open>
                    <summary className="font-semibold text-gray-900 text-sm sm:text-base cursor-pointer list-none flex justify-between items-center select-none">
                      <h3 className="text-sm sm:text-base font-semibold text-gray-900 inline m-0 p-0">What is {product.data.name}?</h3>
                      <span className="text-gray-400 group-open:rotate-180 transition-transform ml-2 shrink-0">▼</span>
                    </summary>
                    <p className="mt-2 text-xs sm:text-sm text-gray-600 leading-relaxed pl-0.5">
                      {cleanProductDescription(product.data.description) || `The ${product.data.name} is a high-quality ${product.data.category || "industrial"} product engineered for durability and reliability in commercial and industrial environments.`}
                    </p>
                  </details>

                  {product.data.materials && (
                    <details className="group border border-gray-200/80 rounded-lg p-3.5 bg-gray-50/50 hover:bg-orange-50/20 transition-colors">
                      <summary className="font-semibold text-gray-900 text-sm sm:text-base cursor-pointer list-none flex justify-between items-center select-none">
                        <h3 className="text-sm sm:text-base font-semibold text-gray-900 inline m-0 p-0">What materials are used to manufacture this product?</h3>
                        <span className="text-gray-400 group-open:rotate-180 transition-transform ml-2 shrink-0">▼</span>
                      </summary>
                      <p className="mt-2 text-xs sm:text-sm text-gray-600 leading-relaxed pl-0.5">
                        This product is manufactured from high-quality {product.data.materials}, ensuring structural strength, heat resistance, and long-term performance under demanding operating conditions.
                      </p>
                    </details>
                  )}

                  {product.data.warranty && (
                    <details className="group border border-gray-200/80 rounded-lg p-3.5 bg-gray-50/50 hover:bg-orange-50/20 transition-colors">
                      <summary className="font-semibold text-gray-900 text-sm sm:text-base cursor-pointer list-none flex justify-between items-center select-none">
                        <h3 className="text-sm sm:text-base font-semibold text-gray-900 inline m-0 p-0">Does this product come with a warranty?</h3>
                        <span className="text-gray-400 group-open:rotate-180 transition-transform ml-2 shrink-0">▼</span>
                      </summary>
                      <p className="mt-2 text-xs sm:text-sm text-gray-600 leading-relaxed pl-0.5">
                        Yes, the {product.data.name} is backed by a {product.data.warranty} warranty, covering structural defects and manufacturer failures during standard operations.
                      </p>
                    </details>
                  )}

                  <details className="group border border-gray-200/80 rounded-lg p-3.5 bg-gray-50/50 hover:bg-orange-50/20 transition-colors">
                    <summary className="font-semibold text-gray-900 text-sm sm:text-base cursor-pointer list-none flex justify-between items-center select-none">
                      <h3 className="text-sm sm:text-base font-semibold text-gray-900 inline m-0 p-0">How do I choose the correct specifications or size?</h3>
                      <span className="text-gray-400 group-open:rotate-180 transition-transform ml-2 shrink-0">▼</span>
                    </summary>
                    <p className="mt-2 text-xs sm:text-sm text-gray-600 leading-relaxed pl-0.5">
                      Browse the specifications section on this page to select the exact dimension, size, or inner slug configuration required for your project. You can submit quotes for bulk volumes directly to verified suppliers.
                    </p>
                  </details>

                  {isBk999 && (
                    <>
                      <details className="group border border-gray-200/80 rounded-lg p-3.5 bg-gray-50/50 hover:bg-orange-50/20 transition-colors">
                        <summary className="font-semibold text-gray-900 text-sm sm:text-base cursor-pointer list-none flex justify-between items-center select-none">
                          <h3 className="text-sm sm:text-base font-semibold text-gray-900 inline m-0 p-0">What is the difference between Bakon BK999 and BK969?</h3>
                          <span className="text-gray-400 group-open:rotate-180 transition-transform ml-2 shrink-0">▼</span>
                        </summary>
                        <p className="mt-2 text-xs sm:text-sm text-gray-600 leading-relaxed pl-0.5">
                          The Bakon BK999 is a 90W high-frequency eddy current lead-free soldering station with rapid thermal recovery, digital calibration, and password temperature lock designed for multi-layer PCBs and heavy ground planes, whereas the BK969 is a 60W standard ceramic heater station suited for general light electronics repair.
                        </p>
                      </details>
                      <details className="group border border-gray-200/80 rounded-lg p-3.5 bg-gray-50/50 hover:bg-orange-50/20 transition-colors">
                        <summary className="font-semibold text-gray-900 text-sm sm:text-base cursor-pointer list-none flex justify-between items-center select-none">
                          <h3 className="text-sm sm:text-base font-semibold text-gray-900 inline m-0 p-0">Is the Bakon BK999 suitable for high-density lead-free soldering?</h3>
                          <span className="text-gray-400 group-open:rotate-180 transition-transform ml-2 shrink-0">▼</span>
                        </summary>
                        <p className="mt-2 text-xs sm:text-sm text-gray-600 leading-relaxed pl-0.5">
                          Yes, the BK999 is engineered specifically for lead-free solder alloys like SAC305. Its high-frequency sensor-close-to-tip design delivers instantaneous thermal compensation, preventing cold joints on high-copper PCB layers.
                        </p>
                      </details>
                    </>
                  )}
                </div>
              </div>
            </section>
          </div>

          <div className="cv-auto pt-8 w-full px-4 sm:px-6 lg:px-12">
            {reviewsSlot}
          </div>


          {uiState.showShareModal && (
            <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-lg p-6 max-w-sm w-full">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold">Share Product</h3>
                  <button
                    onClick={() => setUiState(prev => ({ ...prev, showShareModal: false }))}
                    className="p-1 hover:bg-gray-100 rounded"
                    aria-label="Close share dialog"
                  >
                    <HiXMark className="w-5 h-5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => handleShare('whatsapp')}
                    className="p-3 border border-gray-300 rounded-lg hover:bg-gray-50 text-center"
                  >
                    WhatsApp
                  </button>
                  <button
                    onClick={() => handleShare('facebook')}
                    className="p-3 border border-gray-300 rounded-lg hover:bg-gray-50 text-center"
                  >
                    Facebook
                  </button>
                  <button
                    onClick={() => handleShare('twitter')}
                    className="p-3 border border-gray-300 rounded-lg hover:bg-gray-50 text-center"
                  >
                    Twitter
                  </button>
                  <button
                    onClick={() => handleShare('copy')}
                    className="p-3 border border-gray-300 rounded-lg hover:bg-gray-50 text-center"
                  >
                    Copy Link
                  </button>
                </div>
              </div>
            </div>
          )}

          {uiState.showStockAlert && (
            <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-lg p-6 max-w-md w-full">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold">Stock Alert</h3>
                  <button
                    onClick={() => setUiState(prev => ({ ...prev, showStockAlert: false }))}
                    className="p-1 hover:bg-gray-100 rounded"
                    aria-label="Close stock alert dialog"
                  >
                    <HiXMark className="w-5 h-5" />
                  </button>
                </div>
                <p className="text-gray-600 mb-4">
                  Enter your email to get notified when {product.data.name} is back in stock.
                </p>
                <input
                  type="email"
                  value={userEmail}
                  onChange={(e) => setUserEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full p-3 border border-gray-300 rounded-lg mb-4 focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                />
                <div className="flex gap-3">
                  <button
                    onClick={() => setUiState(prev => ({ ...prev, showStockAlert: false }))}
                    className="flex-1 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleStockAlert}
                    className="flex-1 py-2 bg-orange-700 text-white rounded-lg hover:bg-orange-800"
                  >
                    Notify Me
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-200 px-3 py-2.5 sm:hidden z-40 shadow-lg pb-[max(0.625rem,env(safe-area-inset-bottom))]">
            <div className="flex gap-2">
              {isQuarantinedOrQuote ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      trackLeadEvent("quote_submit", {
                        source: "mobile_sticky_quote",
                        item_name: product.data.name,
                      });
                      setShowInquiryForm(true);
                    }}
                    className="flex-1 py-3 bg-[#c2410c] hover:bg-[#9a3412] text-white font-semibold rounded-md text-sm text-center"
                  >
                    Request Quote
                  </button>
                  <a
                    href={whatsappInquiryUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-md text-sm text-center flex items-center justify-center gap-1.5"
                  >
                    <FaWhatsapp className="text-base" />
                    <span>WhatsApp</span>
                  </a>
                </>
              ) : product.data.type === "affiliate" ? (
                <a
                  href={product.data.affiliateLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-3 bg-green-700 text-white text-center font-semibold rounded-md text-sm"
                >
                  Buy Now
                </a>
              ) : (
                <>
                  <button
                    onClick={handleAddToCart}
                    disabled={uiState.isCartLoading || currentStock <= 0}
                    className="flex-1 py-3 bg-[#c2410c] hover:bg-[#9a3412] text-white font-semibold rounded-md disabled:opacity-50 text-sm"
                  >
                    {uiState.isCartLoading ? "Adding..." : "Add to Cart"}
                  </button>
                  <button
                    onClick={handleBuyNow}
                    disabled={uiState.isBuyNowLoading || currentStock <= 0}
                    className="flex-1 py-3 bg-green-700 text-white font-semibold rounded-md disabled:opacity-50 text-sm"
                  >
                    {uiState.isBuyNowLoading ? "Processing..." : "Buy Now"}
                  </button>
                </>
              )}
            </div>
          </div>
        </main>
      )}

      {showInquiryForm && (
        <InquiryForm
          isOpen
          onClose={() => setShowInquiryForm(false)}
          product={{
            _id: product.data._id,
            name: product.data.name,
            category: product.data.category,
          }}
        />
      )}

      {showWhatsAppModal && (() => {
        const rawSlug = (product.data as any).urlSlug || (typeof product.data.slug === 'object' ? (product.data.slug as any)?.slug : product.data.slug);
        const productSlug = `/product/${rawSlug || product.data._id}`;
        const fullProductUrl = `https://www.optimaconnect.in${productSlug}`;
        const currentPrice = dynamicProductDetails.finalPrice || product.data.discountPrice || product.data.price || 0;
        const basePrice = dynamicProductDetails.basePrice || product.data.price || currentPrice;
        const isDisc = basePrice > currentPrice && currentPrice > 0;
        const priceText = isDisc
          ? `₹${formatPrice(currentPrice)} + ${gstRate}% GST (MRP: ~₹${formatPrice(basePrice)}~)`
          : `₹${formatPrice(currentPrice)} + ${gstRate}% GST`;

        const messageLines = [
          `*Hello Optima Connect, I want to inquire about this product:*`,
          ``,
          `📦 *Product:* ${product.data.name?.replace(/[<>"'&]/g, '') || 'Product'}`,
          `💰 *Price:* ${priceText}`,
          product.data.brand ? `🏢 *Brand:* ${product.data.brand.replace(/[<>"'&]/g, '')}` : '',
          product.data.category ? `📁 *Category:* ${product.data.category.replace(/[<>"'&]/g, '')}` : '',
          ``,
          `🔗 *Product Link:* ${fullProductUrl}`
        ].filter(Boolean).join('\n');

        const whatsappUrl = buildWhatsAppUrl(messageLines);

        return (
          <WhatsAppInquiryModal
            isOpen={showWhatsAppModal}
            onClose={() => setShowWhatsAppModal(false)}
            product={{
              _id: product.data._id,
              name: product.data.name,
              category: product.data.category,
              price: product.data.price,
              discountPrice: currentPrice,
              originalPrice: basePrice,
            }}
            whatsappUrl={whatsappUrl}
            messageText={messageLines}
          />
        );
      })()}
    </>
  );
};

export default ProductDetails;
