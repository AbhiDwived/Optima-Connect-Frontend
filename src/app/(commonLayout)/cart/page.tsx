"use client";

import { useState, useEffect, useCallback } from "react";
import { FREE_SHIPPING_THRESHOLD, shippingFeeForOrder } from "@/lib/constants/shipping";
import { useRouter } from "next/navigation";
import Image from "next/image";
import toast from "react-hot-toast";
import axios from "axios";
import PincodeDeliveryChecker from "../components/ui/PincodeDeliveryChecker";
import CartSkeleton from "../components/skeleton/CartSkeleton";
import { calculateFinalPrice, calculateDiscountPercentage, formatPrice, roundOff } from "@/lib/utils/productUtils";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";
import { trackRemoveFromCart, trackCheckoutInitiated } from "@/app/lib/tracker";
declare global {
  interface Window {
    dataLayer: Record<string, any>[];
  }
}
type CartItem = {
  userId: string;
  productId: string;
  quantity: number;
  name: string;
  price: number;
  originalPrice?: number;
  couponCode?: string | null;
  couponDiscount?: number;
  stockQuantity?: number;
  productImages: string[];
  color?: string | string[];
  size?: string | string[];
  innerSlug?: string;
  innerSubSlug?: string;
  sku?: string;
  sellerEmail?: string;
  sellerName?: string;
};

const CartPage = () => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [showConfirmation, setShowConfirmation] = useState<string | null>(null);
  const [quantityUpdated, setQuantityUpdated] = useState<boolean>(false);
  const [couponCode, setCouponCode] = useState<string>("");
  const [couponError, setCouponError] = useState<string>("");
  const [couponSuccess, setCouponSuccess] = useState<string>("");
  const [appliedCoupons, setAppliedCoupons] = useState<{ [key: string]: any }>({});
  const [totalDiscount, setTotalDiscount] = useState<number>(0);

  const router = useRouter();

  const totalPriceBeforeDiscount = cartItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const totalPrice = Math.max(0, totalPriceBeforeDiscount - totalDiscount);

  const handleCheckoutRedirect = () => {
    if (Object.keys(appliedCoupons).length > 0) {
      localStorage.setItem('appliedCoupons', JSON.stringify(appliedCoupons));
      localStorage.setItem('totalDiscount', totalDiscount.toString());
    } else {
      localStorage.removeItem('appliedCoupons');
      localStorage.removeItem('totalDiscount');
    }

    if (typeof window !== "undefined") {
      window.dataLayer = window.dataLayer || [];

      window.dataLayer.push({
        event: "begin_checkout",
        ecommerce: {
          currency: "INR",
          value: totalPrice,
          items: cartItems.map((item) => ({
            item_id: item.productId,
            item_name: item.name,
            price: item.price,
            quantity: item.quantity,
          })),
        },
      });
    }

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem("token") : null;
      axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/cart-activity/ping`,
        {},
        {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          withCredentials: true,
        }
      ).catch(() => {});
    } catch {
      // non-blocking
    }

    trackCheckoutInitiated(cartItems, totalPrice);
    router.push("/cart/checkout");
  };

  useEffect(() => {
    fetchCartData().finally(() => setLoading(false));
  }, []);

  const fetchCartData = useCallback(async () => {
    const cartData = localStorage.getItem("cart");
    if (cartData) {
      const parsedCart: CartItem[] = JSON.parse(cartData);

      const correctedCart = await Promise.all(parsedCart.map(async (item) => {
        try {
          const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/product/${item.productId}`);
          if (response.ok) {
            const productData = await response.json();
            const product = productData.data;

            if (product.variants) {
              let matchingVariant = product.variants.find((v: any) =>
                v.innerSlug === item.innerSlug &&
                (!item.innerSubSlug || v.innerSubSlug === item.innerSubSlug)
              );

              if (!matchingVariant) {
                matchingVariant = product.variants.find((v: any) =>
                  v.color === item.color && v.size === item.size
                );
              }

              if (matchingVariant) {
                const variantBasePrice = matchingVariant.baseprice || matchingVariant.basePrice || matchingVariant.price || product.price;
                const correctPrice = calculateFinalPrice(
                  variantBasePrice,
                  undefined,
                  matchingVariant.discount ?? product.discountPercentage,
                  matchingVariant.finalprice || matchingVariant.finalPrice
                );

                if (correctPrice) {
                  return { ...item, price: correctPrice };
                }
              }
            }
          }
        } catch (error) {
        }
        return item;
      }));

      const allCartItems = JSON.parse(localStorage.getItem("cart") || "[]");
      const updatedAllItems = allCartItems.map((item: CartItem) => {
        const correctedItem = correctedCart.find(c =>
          c.productId === item.productId &&
          c.userId === item.userId &&
          c.innerSlug === item.innerSlug &&
          c.innerSubSlug === item.innerSubSlug
        );
        return correctedItem || item;
      });
      localStorage.setItem("cart", JSON.stringify(updatedAllItems));

      setCartItems(correctedCart);
    }
  }, []);

  const handleQuantityChange = useCallback((productId: string, variantKey: string, delta: number) => {
    setCartItems((prevItems) => {
      const updatedItems = prevItems.map((item) => {
        const itemVariantKey = `${item.productId}-${item.color || 'no-color'}-${item.size || 'no-size'}-${item.innerSlug || 'no-slug'}-${item.innerSubSlug || 'no-subslug'}`;
        return itemVariantKey === variantKey
          ? { ...item, quantity: Math.max(1, item.quantity + delta) }
          : item;
      });

      const allCartItems = JSON.parse(localStorage.getItem("cart") || "[]");
      const updatedAllItems = allCartItems.map((item: CartItem) => {
        const itemVariantKey = `${item.productId}-${item.color || 'no-color'}-${item.size || 'no-size'}-${item.innerSlug || 'no-slug'}-${item.innerSubSlug || 'no-subslug'}`;
        const updatedItem = updatedItems.find(ui => {
          const uiVariantKey = `${ui.productId}-${ui.color || 'no-color'}-${ui.size || 'no-size'}-${ui.innerSlug || 'no-slug'}-${ui.innerSubSlug || 'no-subslug'}`;
          return uiVariantKey === itemVariantKey;
        });
        return updatedItem || item;
      });

      setTimeout(() => {
        localStorage.setItem("cart", JSON.stringify(updatedAllItems));
      }, 0);

      setQuantityUpdated(true);
      return updatedItems;
    });
  }, []);

  const handleRemoveItem = useCallback(
    (id: string) => {
      const removedItem = cartItems.find((item) => item.productId === id);
      const updatedCart = cartItems.filter((item) => item.productId !== id);
      localStorage.setItem("cart", JSON.stringify(updatedCart));
      setCartItems(updatedCart);
      toast.success("Item removed from cart!");
      window.dispatchEvent(new Event("cartUpdated"));

      if (removedItem) {
        trackRemoveFromCart({
          productId: removedItem.productId,
          name: removedItem.name,
          price: removedItem.price,
          quantity: removedItem.quantity,
          remainingCartItems: updatedCart.length,
        });
      }
    },
    [cartItems]
  );

  const showConfirmationModal = (id: string) => {
    setShowConfirmation(id);
  };

  const handleConfirmation = (id: string, confirm: boolean) => {
    if (confirm) {
      handleRemoveItem(id);
    }
    setShowConfirmation(null);
  };

  useEffect(() => {
    if (quantityUpdated) {
      toast.success("Quantity updated successfully!");
      setQuantityUpdated(false);
    }
  }, [quantityUpdated]);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) {
      setCouponError("Please enter a coupon code.");
      setCouponSuccess("");
      return;
    }

    try {
      const trimmedCode = couponCode.trim().toUpperCase();

      let resolvedUserId: string | undefined = undefined;
      try {
        const storedUser = typeof window !== 'undefined' ? localStorage.getItem("user") : null;
        if (storedUser) {
          const parsed = JSON.parse(storedUser);
          resolvedUserId = parsed._id || parsed.id;
        }
      } catch {}

      // 1. Try Cart-level / Global Coupon First (e.g. DIWALI300)
      try {
        const globalRes = await axios.post(
          `${process.env.NEXT_PUBLIC_API_URL}/coupon/apply`,
          {
            code: trimmedCode,
            totalAmount: totalPriceBeforeDiscount,
            userId: resolvedUserId,
          }
        );

        if (globalRes.data.success && !globalRes.data.data.productId) {
          const coupon = globalRes.data.data;
          const discount = coupon.discountType === 'percentage'
            ? (totalPriceBeforeDiscount * coupon.discountValue) / 100
            : Math.min(coupon.discountValue, totalPriceBeforeDiscount);

          const newCoupons = {
            __global__: coupon
          };
          setAppliedCoupons(newCoupons);
          setTotalDiscount(discount);
          localStorage.setItem('appliedCoupons', JSON.stringify(newCoupons));
          localStorage.setItem('totalDiscount', discount.toString());
          setCouponError("");
          setCouponSuccess(`Coupon ${coupon.code} applied successfully! Saved ₹${formatPrice(discount)}`);
          setCouponCode("");
          return;
        }
      } catch (err: any) {
        if (err.response?.data?.message?.includes("must be more than") || err.response?.data?.message?.includes("maximum allowed number of times")) {
          setCouponError(err.response.data.message);
          setCouponSuccess("");
          return;
        }
      }

      // 2. Fall back to individual product coupon checking
      let couponApplied = false;

      for (const item of cartItems) {
        if (appliedCoupons[item.productId]) continue;

        try {
          const response = await axios.post(
            `${process.env.NEXT_PUBLIC_API_URL}/coupon/apply`,
            {
              code: trimmedCode,
              productId: item.productId,
              totalAmount: totalPriceBeforeDiscount,
              userId: resolvedUserId,
            }
          );

          if (response.data.success) {
            const newCoupons = {
              ...appliedCoupons,
              [item.productId]: response.data.data
            };
            setAppliedCoupons(newCoupons);

            const discount = response.data.data.discountType === 'percentage'
              ? (item.price * item.quantity * response.data.data.discountValue) / 100
              : Math.min(response.data.data.discountValue, item.price * item.quantity);

            setTotalDiscount(prev => prev + discount);
            localStorage.setItem('appliedCoupons', JSON.stringify(newCoupons));
            localStorage.setItem('totalDiscount', (totalDiscount + discount).toString());
            setCouponError("");
            setCouponSuccess(`Coupon applied successfully! Saved ₹${formatPrice(discount)}`);
            setCouponCode("");
            couponApplied = true;
            break;
          }
        } catch {
          continue;
        }
      }

      if (!couponApplied) {
        setCouponError("Invalid coupon code or not applicable to cart items.");
        setCouponSuccess("");
      }
    } catch {
      setCouponError("Error applying coupon. Please try again.");
      setCouponSuccess("");
    }
  };

  useEffect(() => {
    let discount = 0;
    if (appliedCoupons.__global__) {
      const g = appliedCoupons.__global__;
      discount = g.discountType === 'percentage'
        ? (totalPriceBeforeDiscount * g.discountValue) / 100
        : Math.min(g.discountValue, totalPriceBeforeDiscount);
    } else {
      Object.entries(appliedCoupons).forEach(([productId, coupon]: [string, any]) => {
        const cartItem = cartItems.find(item => item.productId === productId);
        if (cartItem) {
          if (coupon.discountType === 'percentage') {
            discount += (cartItem.price * cartItem.quantity * coupon.discountValue) / 100;
          } else {
            discount += Math.min(coupon.discountValue, cartItem.price * cartItem.quantity);
          }
        }
      });
    }
    setTotalDiscount(discount);
  }, [appliedCoupons, cartItems, totalPriceBeforeDiscount]);

  useEffect(() => {
    if (cartItems.length > 0) {
      if (typeof window !== "undefined") {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({
          event: "view_cart",
          ecommerce: {
            currency: "INR",
            value: totalPrice,
            items: cartItems.map((item) => ({
              item_id: item.productId,
              item_name: item.name,
              price: item.price,
              quantity: item.quantity,
            })),
          },
        });
      }
    }
  }, [cartItems, totalPrice]);

  if (loading) {
    return <CartSkeleton />;
  }

  return (
    <div className="min-h-screen bg-gray-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="container mx-auto">
        <h1 className="text-4xl font-bold text-center text-gray-800 mb-10">
          🛒 Your Shopping Cart
        </h1>

        {cartItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[60vh] text-center">
            <Image
              src="https://i.ibb.co.com/whX10JvN/download-removebg-preview.png"
              alt="Your Optima Connect shopping cart is currently empty"
              title="Your Optima Connect shopping cart is currently empty"
              width={192}
              height={192}
              className="opacity-80"
              priority
              fetchPriority="high"
            />
            <h2 className="text-2xl font-semibold text-gray-700 mt-4">
              Your Shopping Cart is Empty
            </h2>
            <p className="text-gray-700 mt-2">
              {"Looks like you haven't added anything yet."}
            </p>
            <a
              href="/products"
              className="mt-6 px-6 py-2 bg-[#c2410c] text-white rounded-md hover:bg-[#9a3412] transition duration-300 font-medium"
            >
              Browse Products
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-4">
              {cartItems.map((item) => (
                <div
                  key={item.productId}
                  className="relative flex items-center bg-white p-5 rounded-xl shadow-md hover:shadow-lg transition duration-300"
                >
                  <button
                    className="absolute top-3 right-3 text-red-600 text-2xl font-bold hover:text-red-700"
                    onClick={() => showConfirmationModal(item.productId)}
                    aria-label={`Remove ${item.name} from cart`}
                  >
                    &times;
                  </button>

                  <div className="w-24 h-24 rounded-lg overflow-hidden bg-gray-200 flex items-center justify-center">
                    {item.productImages?.length > 0 ? (
                      <Image
                        src={getOptimizedImageUrl(item.productImages[0], '400') || item.productImages[0]}
                        alt={item.name ? `${item.name} in shopping cart` : "Product in shopping cart"}
                        title={item.name ? `${item.name} in shopping cart` : "Product in shopping cart"}
                        width={96}
                        height={96}
                        className="object-contain w-full h-full"
                        onError={async (e) => {
                          const target = e.target as HTMLImageElement;
                          const otherImages = item.productImages?.slice(1) || [];
                          const nextImage = otherImages.find(img => img !== target.src);
                          if (nextImage && target.src !== nextImage) {
                            target.src = nextImage;
                          } else {
                            try {
                              const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/product/${item.productId}`);
                              if (response.ok) {
                                const productData = await response.json();
                                const originalImages = productData.data?.productImages || [];
                                if (originalImages.length > 0) {
                                  target.src = originalImages[0];
                                  return;
                                }
                              }
                            } catch (error) {
                            }
                            target.style.display = 'none';
                            const parent = target.parentElement;
                            if (parent) {
                              parent.innerHTML = '<div class="w-full h-full flex items-center justify-center text-gray-500 text-xs">No Image</div>';
                            }
                          }
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-500 text-xs">
                        No Image Available
                      </div>
                    )}
                  </div>

                  <div className="ml-6 flex-1">
                    <h2 className="text-lg font-semibold text-gray-800">
                      {item.name}
                      {(item.innerSlug || item.innerSubSlug) && (
                        <span className="text-sm text-gray-500 font-normal">
                          ({[item.innerSlug, item.innerSubSlug].filter(Boolean).join(', ')})
                        </span>
                      )}
                    </h2>
                    <div className="text-sm text-gray-600 mb-1">
                      {item.originalPrice && item.originalPrice > item.price ? (
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="line-through text-gray-500">
                              ₹{item.originalPrice.toFixed(2)}
                            </span>
                            <span className="font-semibold text-accent-orange-dark">
                              ₹{formatPrice(item.price)}
                            </span>
                            <span className="text-xs text-gray-500">+ GST</span>
                            <span className="text-xs text-red-600 font-medium">
                              {Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100)}% OFF
                            </span>
                          </div>
                          {item.couponCode && (
                            <p className="text-xs text-green-500 mt-1">
                              Additional coupon saved: ₹{(item.couponDiscount || 0).toFixed(2)}
                            </p>
                          )}
                        </div>
                      ) : item.couponCode ? (
                        <div>
                          <p className="text-green-600 font-semibold">
                            With {item.couponCode}: ₹{formatPrice(item.price)} <span className="text-xs font-normal text-gray-500">+ GST</span>
                          </p>
                          <p className="text-xs text-green-500">
                            Coupon saved: ₹{(item.couponDiscount || 0).toFixed(2)}
                          </p>
                        </div>
                      ) : (
                        <p>
                          Price:{" "}
                          <span className="font-semibold">
                            ₹{formatPrice(item.price)}
                          </span>{" "}
                          <span className="text-xs text-gray-500">+ GST</span>
                        </p>
                      )}
                    </div>
                    {item.color && (
                      <div className="flex items-center gap-2 text-sm text-gray-500">
                        <span>Color:</span>
                        <div
                          className="w-4 h-4 rounded-full border border-gray-300"
                          style={{ backgroundColor: Array.isArray(item.color) ? item.color[0] : item.color }}
                          title={Array.isArray(item.color) ? item.color[0] : item.color}
                        ></div>
                        <span className="text-xs">
                          {Array.isArray(item.color) ? item.color[0] : item.color}
                        </span>
                      </div>
                    )}
                    {item.size && (
                      <p className="text-sm text-gray-500">
                        Size: <span className="uppercase">
                          {Array.isArray(item.size) ? item.size[0] : item.size}
                        </span>
                      </p>
                    )}
                    <div className="flex items-center space-x-4 mt-3">
                      <button
                        className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg"
                        onClick={() => {
                          const variantKey = `${item.productId}-${item.color || 'no-color'}-${item.size || 'no-size'}-${item.innerSlug || 'no-slug'}-${item.innerSubSlug || 'no-subslug'}`;
                          handleQuantityChange(item.productId, variantKey, -1);
                        }}
                        disabled={item.quantity <= 1}
                        aria-label={`Decrease quantity of ${item.name}`}
                      >
                        −
                      </button>
                      <span className="text-lg font-semibold text-gray-800">
                        {item.quantity}
                      </span>
                      <button
                        className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg"
                        onClick={() => {
                          const variantKey = `${item.productId}-${item.color || 'no-color'}-${item.size || 'no-size'}-${item.innerSlug || 'no-slug'}-${item.innerSubSlug || 'no-subslug'}`;
                          handleQuantityChange(item.productId, variantKey, 1);
                        }}
                        aria-label={`Increase quantity of ${item.name}`}
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white p-6 rounded-xl shadow-lg sticky top-20">
              <h3 className="text-2xl font-bold text-gray-800 mb-4 border-b pb-2">
                Order Summary
              </h3>

              {/* Diwali Welcome Offer Nudge Card */}
              {Object.keys(appliedCoupons).length === 0 && (
                <div className="mb-4 p-3 bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 border border-orange-200 rounded-lg">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-bold text-orange-900">
                        <span>🪔</span>
                        <span>Diwali Offer: ₹300 OFF</span>
                        <span className="bg-orange-100 text-orange-700 font-mono text-[10px] px-1.5 py-0.5 rounded border border-orange-300">
                          DIWALI300
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-600 mt-0.5">
                        Min. Order Total &gt; ₹4,999 (3 uses per user)
                      </p>
                    </div>
                    {totalPrice > 4999 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setCouponCode("DIWALI300");
                          setTimeout(() => {
                            const btn = document.getElementById("apply-cart-coupon-btn");
                            btn?.click();
                          }, 50);
                        }}
                        className="px-3 py-1 bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold rounded shadow-xs transition shrink-0 cursor-pointer"
                      >
                        Apply ₹300
                      </button>
                    ) : (
                      <span className="text-[11px] text-orange-700 font-medium">
                        Add ₹{formatPrice(Math.max(0, 5000 - totalPrice))} more
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div className="mb-6">
                <label className="block text-gray-700 text-sm font-medium mb-2">
                  Have a coupon code?
                </label>

                {Object.keys(appliedCoupons).length > 0 && (
                  <div className="mb-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-green-800">
                        Applied: {Object.values(appliedCoupons)[0]?.code}
                      </span>
                      <button
                        onClick={() => {
                          setAppliedCoupons({});
                          setTotalDiscount(0);
                          setCouponSuccess("");
                          localStorage.removeItem('appliedCoupons');
                          localStorage.removeItem('totalDiscount');
                        }}
                        className="text-red-500 hover:text-red-700 text-sm"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Enter coupon code"
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-l-lg focus:outline-none focus:ring-2 focus:ring-orange-400"
                    disabled={Object.keys(appliedCoupons).length > 0}
                  />
                  <button
                    id="apply-cart-coupon-btn"
                    onClick={handleApplyCoupon}
                    disabled={Object.keys(appliedCoupons).length > 0}
                    className="px-5 py-2 bg-orange-500 text-white font-semibold rounded-r-lg hover:bg-orange-600 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
                  >
                    Apply
                  </button>
                </div>
                {couponError && (
                  <p className="text-red-500 text-sm mt-2">{couponError}</p>
                )}
                {couponSuccess && (
                  <p className="text-green-600 text-sm mt-2">{couponSuccess}</p>
                )}
              </div>

              {totalPrice > 0 && (
                <div className={`mb-6 p-3 rounded-lg border text-sm ${
                  totalPrice >= FREE_SHIPPING_THRESHOLD
                    ? 'bg-green-50 border-green-200 text-green-800'
                    : 'bg-orange-50 border-orange-200 text-orange-800'
                }`}>
                  {totalPrice >= FREE_SHIPPING_THRESHOLD ? (
                    <div className="flex items-center gap-2">
                      <span>🎉</span>
                      <span className="font-semibold">Congratulations! You have qualified for FREE Delivery.</span>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center justify-between mb-1.5 font-medium">
                        <span>🚚 Add <strong>₹{formatPrice(FREE_SHIPPING_THRESHOLD - totalPrice)}</strong> more for FREE Delivery</span>
                        <span>₹{formatPrice(totalPrice)}/₹{FREE_SHIPPING_THRESHOLD}</span>
                      </div>
                      <div className="w-full bg-orange-200 rounded-full h-2">
                        <div
                          className="bg-orange-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${Math.min(100, Math.round((totalPrice / FREE_SHIPPING_THRESHOLD) * 100))}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="mb-6 space-y-2">
                {(() => {
                  const originalTotal = cartItems.reduce((total, item) =>
                    total + (item.originalPrice || item.price) * item.quantity, 0
                  );
                  const productDiscount = originalTotal - totalPriceBeforeDiscount;
                  const discountPercentage = originalTotal > 0 ? Math.round((productDiscount / originalTotal) * 100) : 0;
                  const deliveryCharge = shippingFeeForOrder(totalPrice);
                  const finalPayable = roundOff(totalPrice + deliveryCharge);

                  return (
                    <>
                      <div className="flex justify-between text-base text-gray-800">
                        <span>Original Total Price:</span>
                        <span>₹{formatPrice(originalTotal)}</span>
                      </div>

                      {productDiscount > 0 && (
                        <div className="flex justify-between text-sm text-red-600">
                          <span>Product Discount ({discountPercentage}% off):</span>
                          <span>-₹{formatPrice(productDiscount)}</span>
                        </div>
                      )}

                      {totalDiscount > 0 && (
                        <div className="flex justify-between text-sm text-green-600">
                          <span>Coupon Discount ({Object.values(appliedCoupons)[0]?.code}):</span>
                          <span>-₹{formatPrice(totalDiscount)}</span>
                        </div>
                      )}

                      <div className="flex justify-between text-sm text-gray-700">
                        <div className="flex flex-col">
                          <span>Delivery Charges:</span>
                          {deliveryCharge > 0 && (
                            <span className="text-[11px] text-gray-500">Taxable (+18% GST at checkout)</span>
                          )}
                        </div>
                        <span className={deliveryCharge === 0 ? "text-green-600 font-semibold" : "font-medium"}>
                          {deliveryCharge === 0 ? "FREE" : `₹${formatPrice(deliveryCharge)}`}
                        </span>
                      </div>

                      <div className="flex justify-between text-sm font-medium text-gray-800 bg-gray-50 px-2 py-1 rounded">
                        <span>Taxable Amount (Incl. Delivery):</span>
                        <span>₹{formatPrice(totalPrice + deliveryCharge)}</span>
                      </div>

                      <div className="border-t pt-2">
                        <div className="flex justify-between text-lg font-semibold">
                          <span>Total to Pay:</span>
                          <span className="text-accent-orange-dark">
                            ₹{formatPrice(finalPayable)}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 text-right mt-1">+ GST, calculated at checkout</p>
                      </div>
                    </>
                  );
                })()}
              </div>

              <PincodeDeliveryChecker
                cartItems={cartItems.map(item => ({
                  productId: item.productId,
                  sellerEmail: item.sellerEmail || '',
                  sellerName: item.sellerName || 'Unknown Seller',
                  quantity: item.quantity
                }))}
                className="mb-4"
              />

              <button
                onClick={handleCheckoutRedirect}
                className="w-full py-3 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 transition"
              >
                Proceed to Checkout
              </button>
            </div>
          </div>
        )}
      </div>

      {showConfirmation && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg max-w-sm w-full">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">
              Remove this item from cart?
            </h3>
            <div className="flex justify-end gap-4">
              <button
                onClick={() => handleConfirmation(showConfirmation, true)}
                className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Yes
              </button>
              <button
                onClick={() => handleConfirmation(showConfirmation, false)}
                className="px-6 py-2 bg-gray-400 text-white rounded-lg hover:bg-gray-500"
              >
                No
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CartPage;
