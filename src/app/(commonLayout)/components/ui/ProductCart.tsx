"use client";

import { useState, useEffect, startTransition } from "react";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import { Star, Heart, ShoppingCart } from "lucide-react";
import { WhatsAppIcon } from "@/app/components/icons/WhatsAppIcon";
import toast from "react-hot-toast";
import { buildWhatsAppUrl } from "@/lib/constants/contact";
import { trackLeadEvent } from "@/app/lib/analyticsEcommerce";
import { calculateDiscountPercentage, calculateFinalPrice, formatPrice, getGstRate, MAX_DISPLAY_DISCOUNT_PCT } from "@/lib/utils/productUtils";
import { getOptimizedImageUrl, getSafeImageUrl } from "@/lib/utils/imageUrlHelper";
import { getProductAltText, getProductImageTitle } from "@/lib/utils/seoImageHelper";
import { hasAuthSession } from "@/app/lib/authSession";

export interface Specification {
  _id?: string;
  key: string;
  value: string;
}

export interface ProductVariant {
  _id?: string;
  color?: string;
  size?: string;
  sku?: string;
  price?: number;
  stock?: number;
  images?: string[];
  weight?: number;
  innerSlug?: string;
  innerSubSlug?: string;
  baseprice?: number;
  discount?: number;
  finalprice?: number;
  description?: string;
  variantDescription?: string;
  specification?: Specification[];
}

export interface Slug {
  _id: string;
  name: string;
  slug: string;
  description?: string;
}

export interface SubSlug {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  parentSlug: string;
}

export type Product = {
  _id: string;
  name: string;
  description: string;
  price: number;
  gstRate?: number;
  stockQuantity: number;
  stock?: number;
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

  innerSlug?: string;
  innerSubSlug?: string;
  defaultDescription?: string;
  variantDescription?: string;
  addedBy?: string;

  slug: string | Slug;
  subSlug?: SubSlug;
  urlSlug?: string;

  type?: 'own' | 'affiliate';
  affiliateLink?: string;
  discountPrice?: number;
  discountPercentage?: number;
  finalPrice?: number;
  brand?: string;
  tags?: string[];

  variants?: ProductVariant[];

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
};

type ProductCartProps = {
  products: Product[];
  columns?: number;
  singleRow?: boolean;
  eagerCount?: number;
};

const singleRowItemClass = (index: number, columns?: number) => {
  if (columns === 7) {
    if (index < 2) return "";
    if (index === 2) return "hidden sm:block";
    if (index === 3) return "hidden md:block";
    if (index === 4) return "hidden lg:block";
    if (index < 7) return "hidden xl:block";
    return "hidden";
  }
  if (index < 2) return "";
  if (index === 2) return "hidden md:block";
  if (index === 3) return "hidden lg:block";
  return "hidden xl:block";
};

const InquiryForm = dynamic(() => import("./InquiryForm"), { ssr: false });
const WhatsAppInquiryModal = dynamic(
  () => import("./WhatsAppInquiryModal").then((mod) => mod.WhatsAppInquiryModal),
  { ssr: false }
);

let wishlistFetch: Promise<Set<string>> | null = null;
const loadWishlistIds = (): Promise<Set<string>> => {
  if (!hasAuthSession()) return Promise.resolve(new Set<string>());
  if (!wishlistFetch) {
    wishlistFetch = import("axios").then(({ default: axios }) =>
      axios
        .get(`${process.env.NEXT_PUBLIC_API_URL}/wishlist`, {
          withCredentials: true,
        })
        .then((res) => new Set<string>((res.data?.data || []).map((w: any) => String(w.id))))
        .catch(() => {
          wishlistFetch = null;
          return new Set<string>();
        })
    );
  }
  return wishlistFetch;
};

const ProductCart = ({ products, columns, singleRow, eagerCount }: ProductCartProps) => {
  const router = useRouter();
  const authUser = useSelector((state: RootState) => state.auth.user);
  const [showInquiryForm, setShowInquiryForm] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [wishlisted, setWishlisted] = useState<Set<string>>(new Set());
  const [whatsappModalData, setWhatsappModalData] = useState<{
    isOpen: boolean;
    product: any;
    whatsappUrl: string;
    messageText: string;
  }>({
    isOpen: false,
    product: null,
    whatsappUrl: '',
    messageText: '',
  });

  useEffect(() => {
    if (!authUser || !hasAuthSession()) return;
    let alive = true;
    const ric = typeof window !== "undefined" && window.requestIdleCallback
      ? window.requestIdleCallback
      : (cb: () => void) => setTimeout(cb, 3000);

    const handle = ric(() => {
      loadWishlistIds().then((ids) => {
        if (alive && ids.size > 0) {
          startTransition(() => {
            setWishlisted(new Set(ids));
          });
        }
      });
    });

    return () => {
      alive = false;
      if (typeof window !== "undefined" && window.cancelIdleCallback && typeof handle === "number") {
        window.cancelIdleCallback(handle);
      }
    };
  }, [authUser]);

  const maxCount = singleRow ? (columns || 6) : products.length;
  const currentProducts = singleRow ? products.slice(0, maxCount) : products;

  const getProductHref = (product: Product) => {
    const rawSlug = (product as any).urlSlug || (typeof product.slug === 'object' ? (product.slug as any)?.slug : product.slug);
    if (rawSlug && typeof rawSlug === 'string' && rawSlug.trim() !== '') {
      return `/product/${encodeURIComponent(rawSlug.trim())}`;
    }
    const sanitizedName = product.name?.replace(/[<>"'&]/g, '').trim() || '';
    const fallbackSlug = sanitizedName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || product._id;
    return `/product/${encodeURIComponent(fallbackSlug)}`;
  };

  const handleSeeDetails = (product: Product) => {
    router.push(getProductHref(product));
  };

  const requireLogin = () => {
    if (!authUser) {
      toast.error("Please log in first.");
      const currentPath = window.location.pathname + window.location.search;
      setTimeout(() => router.push(`/login?redirect=${encodeURIComponent(currentPath)}`), 1200);
      return null;
    }
    return authUser;
  };

  const handleWishlist = async (e: React.MouseEvent, product: Product) => {
    e.stopPropagation();
    const user = requireLogin();
    if (!user) return;
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    const id = String(product._id);
    const markWishlisted = (on: boolean) => {
      startTransition(() => {
        setWishlisted((prev) => {
          const next = new Set(prev);
          if (on) next.add(id);
          else next.delete(id);
          return next;
        });
      });
      wishlistFetch?.then((ids) => (on ? ids.add(id) : ids.delete(id)));
    };

    const isWishlisted = wishlisted.has(id);
    const { default: axios } = await import("axios");

    markWishlisted(!isWishlisted);

    if (isWishlisted) {
      try {
        await axios.post(`${baseUrl}/wishlist/remove`, { productId: product._id }, { withCredentials: true });
        toast.success("Removed from wishlist.");
      } catch (err: any) {
        const msg = err?.response?.data?.message;
        if (msg === "Not in wishlist") {
        } else if (err?.response?.status === 401) {
          markWishlisted(true);
          requireLogin();
        } else {
          markWishlisted(true);
          toast.error(msg || "Could not update wishlist.");
        }
      }
      return;
    }

    try {
      await axios.post(`${baseUrl}/wishlist/add`, { productId: product._id }, { withCredentials: true });
      toast.success("Added to wishlist!");
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      if (msg === "Already in wishlist") {
      } else if (err?.response?.status === 401) {
        markWishlisted(false);
        requireLogin();
      } else {
        markWishlisted(false);
        toast.error(msg || "Could not update wishlist.");
      }
    }
  };

  const handleQuickAddToCart = async (e: React.MouseEvent, product: Product) => {
    e.stopPropagation();
    if (product.variants && product.variants.length > 0) {
      handleSeeDetails(product);
      return;
    }
    const user = requireLogin();
    if (!user) return;

    try {
      const { default: axios } = await import("axios");
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/cart/add`,
        { productId: product._id, quantity: 1 },
        { withCredentials: true }
      );
      const saved = res.data?.data;

      try {
        const userId = user._id || (user as any).id;
        if (userId) {
          let cart: any[] = [];
          try { cart = JSON.parse(localStorage.getItem("cart") || "[]"); } catch { cart = []; }
          if (!cart.some((i) => i.productId === product._id && i.userId === userId)) {
            cart.push({
              userId,
              productId: product._id,
              quantity: 1,
              name: product.name,
              price: saved?.price ?? calculateFinalPrice(
                product.price,
                product.discountPrice,
                (product as any).discountPercentage,
                (product as any).finalPrice
              ),
              originalPrice: saved?.originalPrice ?? product.price,
              couponCode: null,
              couponDiscount: 0,
              sellerEmail: product.sellerEmail,
              sellerName: product.sellerName,
              stockQuantity: product.stockQuantity,
              productImages: product.productImages,
              color: "",
              size: "",
              sku: product.sku,
              innerSlug: "",
              innerSubSlug: "",
            });
            localStorage.setItem("cart", JSON.stringify(cart));
          }
        }
      } catch {  }

      window.dispatchEvent(new Event("cartUpdated"));
      toast.success("Added to cart!");
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      if (err?.response?.status === 401) requireLogin();
      else if (msg === "Already in cart") toast.error("This product is already in your cart.");
      else if (msg === "Insufficient stock") toast.error("This product is out of stock.");
      else toast.error(msg || "Could not add to cart.");
    }
  };

  const handleOpenWhatsApp = (
    e: React.MouseEvent,
    product: Product,
    sellingPrice: number,
    originalPrice: number,
    isDiscounted: boolean,
    effectiveDiscountPercent: number
  ) => {
    e.stopPropagation();
    e.preventDefault();
    trackLeadEvent("whatsapp_click", { source: "product_card", item_name: product.name, item_category: product.category });

    const productSlug = getProductHref(product);
    const fullProductUrl = `https://www.optimaconnect.in${productSlug}`;

    const stockText =
      product.stockQuantity <= 0
        ? "Out of Stock"
        : product.stockQuantity < 5
        ? `Only ${product.stockQuantity} left`
        : "In Stock";

    const ratingText =
      (product.totalReviews || 0) > 0
        ? `${(product.averageRating || product.rating || 0).toFixed(1)} ★ (${product.totalReviews} reviews)`
        : "";

    const priceText = isDiscounted
      ? `₹${formatPrice(sellingPrice)} + GST (MRP: ~₹${formatPrice(originalPrice)}~ | ${effectiveDiscountPercent}% OFF)`
      : `₹${formatPrice(originalPrice)} + GST`;

    const messageLines = [
      `*Hello Optima Connect, I want to inquire about this product:*`,
      ``,
      `📦 *Product:* ${product.name?.replace(/[<>"'&]/g, "") || "Product"}`,
      `💰 *Price:* ${priceText}`,
      product.brand ? `🏢 *Brand:* ${product.brand.replace(/[<>"'&]/g, "")}` : "",
      product.category ? `📁 *Category:* ${product.category.replace(/[<>"'&]/g, "")}` : "",
      `📊 *Stock Status:* ${stockText}`,
      ratingText ? `⭐ *Rating:* ${ratingText}` : "",
      ``,
      `🔗 *Product Link:* ${fullProductUrl}`,
    ]
      .filter(Boolean)
      .join("\n");

    const whatsappUrl = buildWhatsAppUrl(messageLines);

    setWhatsappModalData({
      isOpen: true,
      product: {
        ...product,
        price: sellingPrice,
        discountPrice: isDiscounted ? sellingPrice : undefined,
        originalPrice: originalPrice,
        basePrice: originalPrice,
        finalPrice: sellingPrice,
      },
      whatsappUrl,
      messageText: messageLines,
    });
  };

  return (
    <>
      <div className={`w-full px-1 py-1 grid gap-1 sm:gap-2 lg:gap-4 ${
        columns === 7
          ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7'
          : columns === 5
            ? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'
            : columns === 4
              ? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4'
              : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6'
        }`}>
        {currentProducts.length > 0 ? (
          currentProducts.map((product, index) => {
            const firstVariant = product.variants?.[0];
            const variantPrice = firstVariant?.baseprice || firstVariant?.price;
            const variantFinalPrice = firstVariant?.finalprice;
            const variantDiscount = firstVariant?.discount;

            const originalPrice = variantPrice || product.price || 0;
            const computedFinalPrice = calculateFinalPrice(
              product.price,
              product.discountPrice,
              (product as any).discountPercentage,
              (product as any).finalPrice
            );
            const sellingPrice = variantFinalPrice || computedFinalPrice || originalPrice;

            const rawDiscountPercent = variantDiscount || calculateDiscountPercentage(
              product.price,
              product.discountPrice,
              (product as any).discountPercentage
            );

            const rawEffectiveDiscount = rawDiscountPercent > 0
              ? Math.round(rawDiscountPercent)
              : (originalPrice > sellingPrice && originalPrice > 0
                  ? Math.round(((originalPrice - sellingPrice) / originalPrice) * 100)
                  : 0);
            const effectiveDiscountPercent = rawEffectiveDiscount > MAX_DISPLAY_DISCOUNT_PCT ? 0 : rawEffectiveDiscount;

            const isDiscounted = effectiveDiscountPercent > 0 && originalPrice > sellingPrice;

            return (
              <div
                key={product._id}
                className={`relative bg-white border rounded-lg overflow-hidden shadow hover:shadow-md transition-transform duration-300 hover:scale-[1.03] group flex flex-col ${singleRow ? singleRowItemClass(index, columns) : ""}`}
              >
                <div className="flex items-center justify-between px-2 pt-1.5 min-h-[44px]">
                  {isDiscounted ? (
                    <span className="ig-card-badge">
                      {effectiveDiscountPercent}% OFF
                    </span>
                  ) : (
                    <span />
                  )}

                  <button
                    onClick={(e) => handleWishlist(e, product)}
                    aria-label={wishlisted.has(String(product._id)) ? "Remove from wishlist" : "Add to wishlist"}
                    title={wishlisted.has(String(product._id)) ? "Remove from wishlist" : "Add to wishlist"}
                    className={`w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-gray-50 hover:bg-gray-100 border border-gray-200 shadow-xs transition-colors cursor-pointer ${
                      wishlisted.has(String(product._id))
                        ? "text-red-500 border-red-300"
                        : "text-gray-500 border-gray-200 hover:text-red-500 hover:border-red-300"
                    }`}
                  >
                    <svg
                      className="w-4 h-4"
                      viewBox="0 0 24 24"
                      fill={wishlisted.has(String(product._id)) ? "currentColor" : "none"}
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-2-3-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                    </svg>
                  </button>
                </div>

                <Link
                  href={getProductHref(product)}
                  prefetch={false}
                  aria-label={product.name?.replace(/[<>"'&]/g, '') || 'View product'}
                  className="block flex-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F85606] rounded-b-lg"
                >
                  <div className="relative w-full h-24 sm:h-36 aspect-square sm:aspect-[4/3] bg-white">
                    {(() => {
                      const validImage =
                        product.productImages?.find(
                           (img) => img && typeof img === "string" && (img.startsWith("http") || img.startsWith("/"))
                        ) ||
                        (typeof (product as any).image === "string" && (product as any).image ? (product as any).image : null) ||
                        product.variants
                          ?.flatMap((v) => v.images || [])
                          .find((img) => img && typeof img === "string" && (img.startsWith("http") || img.startsWith("/"))) ||
                        null;

                      const isAboveTheFold = typeof eagerCount === "number" ? index < eagerCount : false;
                      const productAltText = getProductAltText(product, { context: 'card' });
                      const productTitleText = getProductImageTitle(product, { context: 'card' });
                      const safeImage = validImage ? getSafeImageUrl(validImage, '') : '';
                      return safeImage ? (
                        <Image
                          src={safeImage}
                          alt={productAltText}
                          title={productTitleText}
                          fill
                          priority={isAboveTheFold}
                          loading={isAboveTheFold ? "eager" : "lazy"}
                          fetchPriority={isAboveTheFold ? "high" : "low"}
                          quality={60}
                          sizes="(max-width: 640px) 45vw, (max-width: 1024px) 25vw, 200px"
                          className="object-contain p-2 sm:p-3 group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.src = "/placeholder-image.svg";
                          }}
                        />
                      ) : (
                        <span className="absolute inset-0 flex items-center justify-center text-gray-400 text-sm">
                          No Image
                        </span>
                      );
                    })()}
                  </div>

                  <div className="p-2 sm:p-3 space-y-0.5">
                    <p className="text-xs sm:text-sm font-semibold text-gray-800 truncate">
                      {product.name?.replace(/[<>"'&]/g, '') || 'Product'}
                    </p>

                    {product.brand && (
                      <p className="text-xs text-gray-600">{product.brand.replace(/[<>"'&]/g, '')}</p>
                    )}

                    <p className="text-xs text-gray-600">
                      {product.category?.replace(/[<>"'&]/g, '') || 'Category'}
                    </p>

                    <div className="flex items-baseline flex-wrap gap-1.5 pt-0.5">
                      {isDiscounted ? (
                        <>
                          <span className="text-[#9A3412] font-bold text-xs sm:text-sm">
                            ₹{formatPrice(sellingPrice)}
                          </span>
                          <span className="text-[11px] sm:text-xs text-gray-600 line-through">
                            ₹{formatPrice(originalPrice)}
                          </span>
                        </>
                      ) : (
                        <span className="text-gray-800 font-bold text-xs sm:text-sm">
                          ₹{formatPrice(originalPrice)}
                        </span>
                      )}
                      <span className="text-[10px] text-gray-600">+ {getGstRate(product)}% GST</span>
                    </div>

                    {(product.totalReviews || 0) > 0 && (
                      <div className="flex items-center gap-1 text-xs text-amber-800 group-hover:opacity-0 transition-opacity duration-300">
                        <Star size={13} fill="#d97706" strokeWidth={1.5} className="text-amber-700 shrink-0" />
                        <span className="font-semibold text-gray-800">
                          {(product.averageRating || product.rating || 0).toFixed(1)}
                        </span>
                        <span className="text-gray-600 text-[11px]">({product.totalReviews})</span>
                      </div>
                    )}

                    <div
                      className={`ig-card-stock ${product.stockQuantity <= 0
                        ? "text-red-700"
                        : product.stockQuantity < 5
                          ? "text-red-800"
                          : "text-green-700"
                        }`}
                    >
                      {product.stockQuantity <= 0
                        ? "Out of Stock"
                        : product.stockQuantity < 5
                          ? `Only ${product.stockQuantity} left`
                          : "In Stock"}
                    </div>
                  </div>
                </Link>

                <div className="ig-card-hoverbar">
                  <button
                    type="button"
                    className="ig-card-inquiry-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      setSelectedProduct(product);
                      setShowInquiryForm(true);
                    }}
                  >
                    Inquiry for Bulk Order
                  </button>
                  <button
                    type="button"
                    aria-label={`Inquire about ${product.name || 'Product'} on WhatsApp`}
                    title="Inquire on WhatsApp"
                    className="bg-[#25D366] hover:bg-[#1EBE5D] text-white px-3.5 sm:px-4 min-w-[44px] min-h-[44px] flex items-center justify-center transition-colors border-l border-white/20 cursor-pointer"
                    onClick={(e) =>
                      handleOpenWhatsApp(
                        e,
                        product,
                        sellingPrice,
                        originalPrice,
                        isDiscounted,
                        effectiveDiscountPercent
                      )
                    }
                  >
                    <WhatsAppIcon className="text-xl sm:text-2xl" />
                  </button>
                </div>
              </div>
            );
          })
          ) : (
            <p className="col-span-full text-center text-gray-500">
              No products found.
            </p>
          )}
        </div>

      {showInquiryForm && (
        <InquiryForm
          isOpen
          onClose={() => setShowInquiryForm(false)}
          product={selectedProduct}
        />
      )}

      {whatsappModalData.isOpen && (
        <WhatsAppInquiryModal
          isOpen={whatsappModalData.isOpen}
          onClose={() => setWhatsappModalData((prev) => ({ ...prev, isOpen: false }))}
          product={whatsappModalData.product}
          whatsappUrl={whatsappModalData.whatsappUrl}
          messageText={whatsappModalData.messageText}
        />
      )}
    </>
  );
};

export default ProductCart;
