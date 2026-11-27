"use client";

import React, { useEffect, useState, useMemo } from "react";
import { FREE_SHIPPING_THRESHOLD, FLAT_SHIPPING_FEE, shippingFeeForOrder } from "@/lib/constants/shipping";
import axios from "axios";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import { calculateFinalPrice, calculateDiscountPercentage, formatPrice, roundOff } from "@/lib/utils/productUtils";

import dynamic from "next/dynamic";
import Loading from "@/app/components/ui/Loading";
import toast from "react-hot-toast";
import Image from "next/image";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";
import { getClientCsrfToken } from "@/app/lib/AuthSessionBootstrap";
import { saveStoredCustomerContact } from "@/lib/utils/inquiryHelper";
import { identifyContact } from "@/app/lib/tracker";

const Payment = dynamic(() => import("../../components/ui/Payment"), {
  ssr: false,
  loading: () => <div className="p-4 text-center text-sm text-gray-500">Loading payment gateway...</div>,
});

const OptimizedBannerManager = dynamic(
  () => import("../../../components/banners/OptimizedBannerManager"),
  { ssr: false }
);
const SavedAddressesList = dynamic(() => import("./components/SavedAddressesList"), {
  ssr: false,
  loading: () => <div className="p-4 rounded-xl bg-gray-50 border border-gray-100 animate-pulse h-32" />,
});
import CheckoutPriceDetails from "./components/CheckoutPriceDetails";
import { BannerType } from "../../../components/banners/types";
import {
  X,
  User,
  Phone,
  Mail,
  MapPin,
  Landmark,
  StickyNote,
  ShoppingCart,
  Tag,
  Plus,
  Edit,
  Trash2,
  Home,
  Briefcase,
  Check,
} from "lucide-react";

declare global {
  interface Window {
    gtag: (...args: any[]) => void;
  }
}

type CartItem = {
  deliveryCharges: any;
  defaultDeliveryCharge: any;
  productId: string;
  name: string;
  price: number;
  quantity: number;
  sellerEmail: string;
  sellerName: string;
  color?: string | string[];
  size?: string | string[];
  productImage?: string[];
  productImages: string[];
  innerSlug?: string;
  innerSubSlug?: string;
};

type FormDataType = {
  fullName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  district: string;
  deliveryNote: string;
  country: string;
  [key: string]: string;
};

type UserType = {
  _id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
};

type ObjectId = {
  $oid: string;
};

type Variant = {
  color: string;
  size: string;
  sku: string;
  price: number;
  stock: number;
  images: string[];
  _id: ObjectId;
};

type DeliveryCharge = {
  division: string;
  district: string;
  charge: number;
  _id: ObjectId;
};

type ProductType = {
  _id: ObjectId;
  name: string;
  description: string;
  price: number;
  stockQuantity: number;
  category: string;
  longDescription: string;
  materials: string;
  careInstructions: string;
  specifications: string;
  additionalInfo: string;
  slug: string;
  type: string;
  discountPrice: number;
  brand: string;
  tags: string[];
  variants: Variant[];
  productImages: string[];
  videoUrl: string;
  deliveryCharges: DeliveryCharge[];
  defaultDeliveryCharge: number;
  reviews: any[];
  rating: number;
  totalReviews: number;
  status: string;
  isFeatured: boolean;
  isNewArrival: boolean;
  sellerName: string;
  sellerEmail: string;
  sellerNumber: number;
  features: string[];
  weight: number;
  warranty: string;
  hsnCode?: string;
  gstRate?: number;
  deletedBy: null | string;
  isDeleted: boolean;
  createdAt: {
    $date: string;
  };
  updatedAt: {
    $date: string;
  };
  __v: number;
};

const CheckoutSkeleton = () => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-pulse">
    <div className="bg-white p-8 rounded-xl shadow-md border border-gray-200 space-y-4">
      <div className="h-7 bg-gray-200 rounded w-1/2 mb-6" />
      <div className="space-y-3">
        <div className="h-10 bg-gray-100 rounded" />
        <div className="h-10 bg-gray-100 rounded" />
        <div className="h-20 bg-gray-100 rounded" />
        <div className="h-10 bg-gray-100 rounded" />
      </div>
    </div>
    <div className="bg-white p-8 rounded-xl shadow-md border border-gray-200 space-y-4">
      <div className="h-7 bg-gray-200 rounded w-1/2 mb-6" />
      <div className="space-y-3">
        <div className="h-12 bg-gray-100 rounded" />
        <div className="h-12 bg-gray-100 rounded" />
        <div className="h-12 bg-gray-100 rounded" />
      </div>
    </div>
  </div>
);

const CheckoutPage = () => {
  const router = useRouter();
  const authUser = useSelector((state: RootState) => state.auth.user);
  const isAuthInitialized = useSelector((state: RootState) => state.auth.isInitialized);

  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalAmount, setTotalAmount] = useState(0);
  const [shippingCost, setShippingCost] = useState(0);
  const [shiprocketCharges, setShiprocketCharges] = useState(0);
  const [singleShipping, setSingleShipping] = useState(0);
  const [user, setUser] = useState<UserType | null>(null);
  const [formData, setFormData] = useState<FormDataType>({
    fullName: "",
    phone: "",
    email: "",
    address: "",
    city: "Mumbai",
    state: "",
    district: "",
    deliveryNote: "",
    country: "India",
  });
  const [paymentMethod, setPaymentMethod] = useState("online");
  const COD_MAX_ORDER_AMOUNT = 0; // COD disabled for all orders
  const COD_OTP_THRESHOLD = 0;
  const [codOtpStep, setCodOtpStep] = useState<"idle" | "sent" | "confirmed">("idle");
  const [codOtpInput, setCodOtpInput] = useState("");
  const [codOtpLoading, setCodOtpLoading] = useState(false);
  const [showHdfc, setShowHdfc] = useState(false);
  const [transactionId, setTransactionId] = useState("");
  const [sellerUpiId, setSellerUpiId] = useState("");
  const [finalUpiId, setFinalUpiId] = useState("example@upi");
  const [isFirstOrder, setIsFirstOrder] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isMultipleSellers, setIsMultipleSellers] = useState(false);
  const [fetchedProducts, setFetchedProducts] = React.useState<ProductType[]>([]);
  const [states, setStates] = useState<string[]>([]);
  const [districts, setDistricts] = useState<string[]>([]);
  const [loadingStates, setLoadingStates] = useState(false);
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState<any>(null);
  const [addresses, setAddresses] = useState<any[]>([]);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [editingAddress, setEditingAddress] = useState<any>(null);
  const [addressFormData, setAddressFormData] = useState({
    name: '',
    phone: '',
    pincode: '',
    locality: '',
    address: '',
    city: '',
    state: '',
    landmark: '',
    alternatePhone: '',
    addressType: 'Home',
    companyName: '',
    gstin: '',
    pan: ''
  });

  const [appliedCoupons, setAppliedCoupons] = useState<{ [key: string]: any }>({});
  const [totalDiscount, setTotalDiscount] = useState(0);
  const [discountedTotal, setDiscountedTotal] = useState(0);

  const [taxAmount, setTaxAmount] = useState(0);
  const [cgst, setCgst] = useState(0);
  const [sgst, setSgst] = useState(0);
  const [igst, setIgst] = useState(0);
  const [taxType, setTaxType] = useState<"INTRASTATE" | "INTERSTATE">("INTRASTATE");
  const [buyerState, setBuyerState] = useState<string>("");
  const [taxRegion, setTaxRegion] = useState("IN");
  const [sellerStates, setSellerStates] = useState<{ [key: string]: string }>({});
  const [sellerStatesFetched, setSellerStatesFetched] = useState(false);

  const [couponCode, setCouponCode] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');

  const [gstinVerifying, setGstinVerifying] = useState(false);
  const [gstinValid, setGstinValid] = useState<boolean | null>(null);

  const [pendingCreatedOrders, setPendingCreatedOrders] = useState<{ orderId: string; additionalOrderIds?: string[] } | null>(null);

  useEffect(() => {
    const savedCoupons = localStorage.getItem('appliedCoupons');
    const savedDiscount = localStorage.getItem('totalDiscount');

    if (savedCoupons && savedDiscount) {
      setAppliedCoupons(JSON.parse(savedCoupons));
      setTotalDiscount(parseFloat(savedDiscount));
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
  }, []);

  useEffect(() => {
    let active = true;
    setLoadingStates(true);
    import('country-state-city').then(({ State }) => {
      const indianStates = State.getStatesOfCountry('IN');
      if (active) setStates(indianStates.map(state => state.name));
    }).catch((error) => {
      console.error('Error loading states:', error);
    }).finally(() => {
      if (active) setLoadingStates(false);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    const stateToUse = addressFormData.state;
    if (!stateToUse) {
      setDistricts([]);
      return;
    }

    setLoadingDistricts(true);
    import('country-state-city').then(({ State, City }) => {
      const indianStates = State.getStatesOfCountry('IN');
      const selectedState = indianStates.find(state => state.name === stateToUse);

      if (!active) return;
      if (selectedState) {
        const cities = City.getCitiesOfState('IN', selectedState.isoCode);
        setDistricts(cities.map(city => city.name));
      } else {
        setDistricts([]);
      }
    }).catch((error) => {
      console.error('Error loading cities:', error);
      if (active) setDistricts([]);
    }).finally(() => {
      if (active) setLoadingDistricts(false);
    });
    return () => { active = false; };
  }, [addressFormData.state]);

  useEffect(() => {
    if (!isAuthInitialized) return;

    if (!authUser) {
      toast.error("Please log in to continue to checkout.", {
        id: "checkout-auth-missing",
      });
      router.push("/login?redirect=/cart/checkout");
      return;
    }

    const storedCart = localStorage.getItem("cart");
    const items: CartItem[] = storedCart ? JSON.parse(storedCart) : [];

    setCartItems(items);
    calculateTotal(items);
    setUser(authUser as any);

    setFormData({
      fullName: authUser.name || "",
      phone: authUser.phone || "",
      email: authUser.email || "",
      address: authUser.address || "",
      city: "Mumbai",
      state: "",
      district: "",
      deliveryNote: "",
      country: "India",
    });

    const targetUserId = (authUser._id || authUser.id) as string | undefined;
    if (targetUserId) {
      checkFirstOrder(targetUserId);
    }
    if (authUser.phone || authUser.email) {
      saveStoredCustomerContact({
        name: authUser.name,
        phone: authUser.phone,
        email: authUser.email,
      });
      identifyContact({
        name: authUser.name,
        phone: authUser.phone,
        email: authUser.email,
      });
    }
    fetchAddresses();
    setLoading(false);
  }, [isAuthInitialized, authUser, router]);

  const handleAddressSelect = (address: any) => {
    setSelectedAddress(address);
    setFormData({
      fullName: address.name,
      phone: address.phone,
      email: formData.email,
      address: `${address.address}, ${address.locality}${address.landmark ? `, Near ${address.landmark}` : ''}`,
      city: address.city,
      state: address.state,
      district: address.city,
      deliveryNote: "",
      country: "India",
    });
    if (address.phone || formData.email) {
      saveStoredCustomerContact({
        name: address.name,
        phone: address.phone,
        email: formData.email,
      });
      identifyContact({
        name: address.name,
        phone: address.phone,
        email: formData.email,
      });
    }
  };

  const fetchAddresses = async () => {
    try {
      const response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/address`, {
        withCredentials: true,
      });
      const addressData = response.data.data;
      setAddresses(addressData);

      if (addressData.length > 0 && !selectedAddress) {
        handleAddressSelect(addressData[0]);
      }
    } catch (error) {

    }
  };

  const handleAddressSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (editingAddress) {
        await axios.put(`${process.env.NEXT_PUBLIC_API_URL}/address/${editingAddress._id}`, addressFormData, {
          withCredentials: true,
        });
        toast.success('Address updated successfully');
      } else {
        const addressData = {
          ...addressFormData,
          locality: addressFormData.locality || addressFormData.city
        };
        await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/address`, addressData, {
          withCredentials: true,
        });
        toast.success('Address added successfully');
      }

      if (addressFormData.phone || addressFormData.name) {
        saveStoredCustomerContact({
          name: addressFormData.name,
          phone: addressFormData.phone,
          email: formData.email,
        });
        identifyContact({
          name: addressFormData.name,
          phone: addressFormData.phone,
          email: formData.email,
        });
      }

      resetAddressForm();
      fetchAddresses();
    } catch (error) {
      toast.error('Error saving address');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!confirm('Are you sure you want to delete this address?')) return;

    try {
      await axios.delete(`${process.env.NEXT_PUBLIC_API_URL}/address/${id}`, {
        withCredentials: true,
      });
      toast.success('Address deleted successfully');
      fetchAddresses();
    } catch (error) {
      toast.error('Error deleting address');
    }
  };

  const resetAddressForm = () => {
    setAddressFormData({
      name: '',
      phone: '',
      pincode: '',
      locality: '',
      address: '',
      city: '',
      state: '',
      landmark: '',
      alternatePhone: '',
      addressType: 'Home',
      companyName: '',
      gstin: '',
      pan: ''
    });
    setShowAddressForm(false);
    setEditingAddress(null);
  };

  const handleEditAddress = (address: any) => {
    setAddressFormData({
      name: address.name,
      phone: address.phone,
      pincode: address.pincode,
      locality: address.locality,
      address: address.address,
      city: address.city,
      state: address.state,
      landmark: address.landmark || '',
      alternatePhone: address.alternatePhone || '',
      addressType: address.addressType,
      companyName: address.companyName || '',
      gstin: address.gstin || '',
      pan: address.pan || ''
    });
    setEditingAddress(address);
    setShowAddressForm(true);
  };

  const calculateTotal = (items: CartItem[]) => {
    const total = items.reduce(
      (acc, item) => acc + item.price * item.quantity,
      0
    );
    setTotalAmount(total);
    calculateDiscountedTotal(total);
  };

  const calculateDiscountedTotal = (baseTotal: number) => {
    let discount = 0;
    Object.values(appliedCoupons).forEach((coupon: any) => {
      if (coupon.discountType === 'percentage') {
        discount += (baseTotal * coupon.discountValue) / 100;
      } else {
        discount += coupon.discountValue;
      }
    });

    setTotalDiscount(discount);
    const discounted = Math.max(0, baseTotal - discount);
    setDiscountedTotal(discounted);

    // Tax is always calculated on the pre-coupon product subtotal so the coupon
    // reduces the final payable amount directly rather than shrinking the tax base.
    calculateTax(baseTotal);
  };

  const calculateTax = async (subtotal: number) => {
    try {
      let totalTaxAmount = 0;

      cartItems.forEach(item => {
        const product = fetchedProducts.find(p => {
          const productId = typeof p._id === "object" && "$oid" in p._id ? p._id.$oid : p._id;
          return productId === item.productId;
        });

        const itemTotal = item.price * item.quantity;
        const gstRate = (product?.gstRate || 18) / 100;
        totalTaxAmount += itemTotal * gstRate;
      });

      // 18% GST on delivery and courier charges
      const effectiveShipping = (shippingCost || 0) + (shiprocketCharges || 0);
      if (effectiveShipping > 0) {
        totalTaxAmount += effectiveShipping * 0.18;
      }

      setTaxAmount(totalTaxAmount);
    } catch (error) {
      const effectiveShipping = (shippingCost || 0) + (shiprocketCharges || 0);
      const fallbackTax = (subtotal + effectiveShipping) * 0.18;
      setTaxAmount(fallbackTax);
    }
  };

  useEffect(() => {
    calculateTotal(cartItems);
  }, [cartItems]);

  useEffect(() => {
    calculateDiscountedTotal(totalAmount);
  }, [appliedCoupons, totalAmount]);

  useEffect(() => {
    if (totalAmount > 0 && fetchedProducts.length > 0) {
      calculateTax(totalAmount);
    }
  }, [shippingCost, shiprocketCharges, totalAmount, fetchedProducts]);

  const checkFirstOrder = async (userId: string) => {
    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout/check-first-order/${userId}`,
        null,
        { withCredentials: true }
      );
      setIsFirstOrder(response.data.isFirstOrder);
    } catch (error: any) {

      toast.error(
        "There was an error checking the first order. Please try again later."
      );
    }
  };

  const handleRemoveItem = (productId: string) => {
    const updatedCart = cartItems.filter(
      (item) => item.productId !== productId
    );
    setCartItems(updatedCart);
    localStorage.setItem("cart", JSON.stringify(updatedCart));
    calculateTotal(updatedCart);

    const updatedCoupons = { ...appliedCoupons };
    delete updatedCoupons[productId];
    setAppliedCoupons(updatedCoupons);

    setSellerStatesFetched(false);

    window.dispatchEvent(new Event("cartUpdated"));
    toast.success("Item removed from cart.");
  };

  const buildSellerOrderPayloads = (): any[] => {
    const activeCouponCode = Object.values(appliedCoupons)[0]?.code || undefined;
    const itemsGroupedBySeller: Record<string, CartItem[]> = {};
    cartItems.forEach((item) => {
      if (!itemsGroupedBySeller[item.sellerEmail]) {
        itemsGroupedBySeller[item.sellerEmail] = [];
      }
      itemsGroupedBySeller[item.sellerEmail].push(item);
    });

    const sellerEmails = Object.keys(itemsGroupedBySeller);

    return sellerEmails.map((sellerEmail) => {
      const items = itemsGroupedBySeller[sellerEmail];

      const totalAmount = items.reduce(
        (acc, item) => acc + item.price * item.quantity,
        0
      );

      let sellerDiscount = 0;
      if (totalDiscount > 0) {
        const sellerTotal = items.reduce((acc, item) => acc + item.price * item.quantity, 0);
        const totalCartValue = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
        sellerDiscount = (sellerTotal / totalCartValue) * totalDiscount;
      }

      const discountedAmount = Math.max(0, totalAmount - sellerDiscount);

      const totalOrderVal = discountedTotal > 0 ? discountedTotal : totalAmount;
      let shipping = 0;
      if (totalOrderVal > 0 && totalOrderVal < FREE_SHIPPING_THRESHOLD) {
        shipping = sellerEmails.length > 1
          ? Math.round((discountedAmount / Math.max(1, totalOrderVal)) * FLAT_SHIPPING_FEE * 100) / 100
          : FLAT_SHIPPING_FEE;
      }

      let itemTaxAmount = 0;
      for (const item of items) {
        const product = fetchedProducts.find(p => {
          const productId = typeof p._id === "object" && "$oid" in p._id ? p._id.$oid : p._id;
          return productId === item.productId;
        });

        const itemTotal = item.price * item.quantity;
        const gstRate = (product?.gstRate || 18) / 100;
        itemTaxAmount += itemTotal * gstRate;
      }
      const shippingTaxAmount = (shipping + shiprocketCharges) * 0.18;
      const taxAmount = itemTaxAmount + shippingTaxAmount;

      const grandTotal = roundOff(discountedAmount + shipping + shiprocketCharges + taxAmount);

      const originalSellerAmount = items.reduce((acc, item) => {
        const product = fetchedProducts.find(p => {
          const productId = typeof p._id === "object" && "$oid" in p._id ? p._id.$oid : p._id;
          return productId === item.productId;
        });
        const originalPrice = product?.price || item.price;
        return acc + (originalPrice * item.quantity);
      }, 0);

      const shippingDetails = selectedAddress ? {
        fullName: selectedAddress.name || '',
        phone: selectedAddress.phone || '',
        email: formData.email || user?.email || 'customer@example.com',
        address: `${selectedAddress.address || ''}, ${selectedAddress.locality || ''}${selectedAddress.landmark ? `, Near ${selectedAddress.landmark}` : ''}`,
        city: selectedAddress.city || '',
        state: selectedAddress.state || '',
        district: selectedAddress.city || selectedAddress.state || '',
        deliveryNote: formData.deliveryNote || '',
        country: "India",
        pincode: selectedAddress.pincode || '',
        addressType: selectedAddress.addressType || 'Home'
      } : {
        fullName: formData.fullName || '',
        phone: formData.phone || '',
        email: formData.email || user?.email || 'customer@example.com',
        address: formData.address || '',
        city: formData.city || '',
        state: formData.state || '',
        district: formData.district || formData.city || '',
        deliveryNote: formData.deliveryNote || '',
        country: formData.country || 'India'
      };

      const buyerState = selectedAddress?.state || formData.state;
      const firstOrderItem = items[0];
      const sellerState = firstOrderItem ? sellerStates[firstOrderItem.sellerEmail] : null;

      const isIntrastate = buyerState && sellerState && buyerState === sellerState;

      let cgst = 0, sgst = 0, igst = 0;
      if (isIntrastate) {
        cgst = taxAmount / 2;
        sgst = taxAmount / 2;
      } else {
        igst = taxAmount;
      }

      return {
        userId: user?._id,
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          price: item.price,
          sellerEmail: item.sellerEmail,
          sellerName: item.sellerName,
          color: Array.isArray(item.color) ? item.color[0] : (item.color || ""),
          size: Array.isArray(item.size) ? item.size[0] : (item.size || ""),
          name: item.name || "",
          productImage: item.productImages || [],
          innerSlug: item.innerSlug || "",
          innerSubSlug: item.innerSubSlug || "",
        })),
        totalAmount: discountedAmount,
        originalAmount: originalSellerAmount,
        totalPrice: discountedAmount,
        discount: sellerDiscount,
        couponCode: activeCouponCode,
        shippingCost: shipping,
        deliveryCharges: shiprocketCharges,
        deliveryGST: roundOff(shippingTaxAmount),
        grandTotal,
        taxAmount: taxAmount,
        cgst: cgst,
        sgst: sgst,
        igst: igst,
        taxType: isIntrastate ? "INTRASTATE" : "INTERSTATE",
        taxRegion: "IN",
        status: "Pending", 
        adminPaymentStatus: "pending",
        orderDate: new Date().toISOString(),
        shippingDetails: {
          fullName: shippingDetails.fullName,
          phone: shippingDetails.phone,
          email: shippingDetails.email || user?.email || 'customer@example.com',
          address: shippingDetails.address,
          city: shippingDetails.city,
          district: shippingDetails.district,
          deliveryNote: shippingDetails.deliveryNote || 'No special instructions',
          country: shippingDetails.country,
          state: buyerState,
          pincode: selectedAddress?.pincode || addressFormData.pincode || '',
          gstin: selectedAddress?.gstin || addressFormData.gstin || '',
          pan: selectedAddress?.pan || addressFormData.pan || ''
        },
        deliveryNote: shippingDetails.deliveryNote || 'No special instructions',
        paymentMethod: "hdfc",
      };
    });
  };

  const handleHdfcOrder = async (paymentData: any) => {
    if (!authUser) {
      toast.error("You need to be logged in to place an order.");
      router.push("/login");
      return;
    }

    if (!cartItems || cartItems.length === 0) {
      toast.error("Your cart is empty.");
      return;
    }

    if (!selectedAddress && addresses.length > 0) {
      toast.error("Please select a delivery address.");
      return;
    }

    const currentShippingDetails = selectedAddress ? {
      fullName: selectedAddress.name,
      phone: selectedAddress.phone,
      state: selectedAddress.state,
      city: selectedAddress.city,
      address: selectedAddress.address,
      pincode: selectedAddress.pincode
    } : formData;

    if (!currentShippingDetails.fullName || !currentShippingDetails.phone ||
      !currentShippingDetails.state || !currentShippingDetails.city ||
      !currentShippingDetails.address ||
      (selectedAddress && !currentShippingDetails.pincode)) {
      toast.error("Please fill in all required delivery information including pincode.");
      return;
    }

    setLoading(true);

    try {
      const payloads = buildSellerOrderPayloads();

      const orderPromises = payloads.map(async (baseOrderData) => {
        const orderData = {
          ...baseOrderData,
          transactionId: paymentData.gateway_payment_id,
          gatewayOrderId: paymentData.gateway_order_id,
          gatewaySignature: paymentData.gateway_signature,
          paymentDetails: {
            orderId: paymentData.gateway_order_id,
            paymentId: paymentData.gateway_payment_id,
            signature: paymentData.gateway_signature
          }
        };

        const response = await axios.post(
          `${process.env.NEXT_PUBLIC_API_URL}/checkout`,
          orderData,
          {
            withCredentials: true,
            headers: {
              "Content-Type": "application/json",
            },
          }
        );

        return response.data;
      });

      await Promise.all(orderPromises);

      localStorage.removeItem("cart");
      localStorage.removeItem('appliedCoupons');
      localStorage.removeItem('totalDiscount');
      window.dispatchEvent(new Event("cartUpdated"));

      console.log("✅ Payment successful! Orders placed.");
    } catch (error: any) {
      toast.error("Order failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSendCodOtp = async () => {
    toast.error("Cash on Delivery is not available at your location. Please pay online.");
    setPaymentMethod("online");
    setCodOtpStep("idle");
    setCodOtpInput("");
  };

  const handleConfirmCodOtp = async () => {
    if (codOtpInput.trim().length !== 6) {
      toast.error("Please enter the 6-digit OTP");
      return;
    }
    setCodOtpLoading(true);
    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/checkout/cod-otp/confirm`,
        { otp: codOtpInput },
        { withCredentials: true }
      );
      if (response.data?.success) {
        setCodOtpStep("confirmed");
        toast.success("OTP confirmed — placing your order...");
        await handleOrder();
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Invalid OTP. Please try again.");
    } finally {
      setCodOtpLoading(false);
    }
  };

  const handlePlaceOrderClick = async () => {
    if (paymentMethod === "cod") {
      toast.error("Cash on Delivery is not available at your location. Please pay online.");
      setPaymentMethod("online");
      setCodOtpStep("idle");
      setCodOtpInput("");
      return;
    }
    await handleOrder();
  };

  const handleOrder = async () => {
    if (!authUser) {
      toast.error("You need to be logged in to place an order.");
      router.push("/login");
      return;
    }

    if (!cartItems || cartItems.length === 0) {
      toast.error("Your cart is empty.");
      return;
    }

    if (!selectedAddress && addresses.length > 0) {
      toast.error("Please select a delivery address.");
      return;
    }

    const currentShippingDetails = selectedAddress ? {
      fullName: selectedAddress.name,
      phone: selectedAddress.phone,
      state: selectedAddress.state,
      city: selectedAddress.city,
      address: selectedAddress.address,
      pincode: selectedAddress.pincode
    } : formData;

    if (!currentShippingDetails.fullName || !currentShippingDetails.phone ||
      !currentShippingDetails.state || !currentShippingDetails.city ||
      !currentShippingDetails.address ||
      (selectedAddress && !currentShippingDetails.pincode)) {
      toast.error("Please fill in all required delivery information including pincode.");
      return;
    }

    setLoading(true);

    try {
      const itemsGroupedBySeller: Record<string, CartItem[]> = {};
      cartItems.forEach((item) => {
        if (!itemsGroupedBySeller[item.sellerEmail]) {
          itemsGroupedBySeller[item.sellerEmail] = [];
        }
        itemsGroupedBySeller[item.sellerEmail].push(item);
      });

      const sellerEmails = Object.keys(itemsGroupedBySeller);

      const orderPromises = sellerEmails.map(async (sellerEmail) => {
        const items = itemsGroupedBySeller[sellerEmail];

        const totalAmount = items.reduce(
          (acc, item) => acc + item.price * item.quantity,
          0
        );

        let sellerDiscount = 0;
        if (totalDiscount > 0) {
          const sellerTotal = items.reduce((acc, item) => acc + item.price * item.quantity, 0);
          const totalCartValue = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
          sellerDiscount = (sellerTotal / totalCartValue) * totalDiscount;
        }

        const discountedAmount = Math.max(0, totalAmount - sellerDiscount);

        const totalOrderVal = discountedTotal > 0 ? discountedTotal : totalAmount;
        let shipping = 0;
        if (totalOrderVal > 0 && totalOrderVal < FREE_SHIPPING_THRESHOLD) {
          shipping = sellerEmails.length > 1
            ? Math.round((discountedAmount / Math.max(1, totalOrderVal)) * FLAT_SHIPPING_FEE * 100) / 100
            : FLAT_SHIPPING_FEE;
        }

        let itemTaxAmount = 0;
        for (const item of items) {
          const product = fetchedProducts.find(p => {
            const productId = typeof p._id === "object" && "$oid" in p._id ? p._id.$oid : p._id;
            return productId === item.productId;
          });

          const itemTotal = item.price * item.quantity;
          const gstRate = (product?.gstRate || 18) / 100;
          itemTaxAmount += itemTotal * gstRate;
        }
        const shippingTaxAmount = (shipping + shiprocketCharges) * 0.18;
        const orderTaxAmount = itemTaxAmount + shippingTaxAmount;

        const grandTotal = roundOff(discountedAmount + shipping + shiprocketCharges + orderTaxAmount);

        const originalSellerAmount = items.reduce((acc, item) => {
          const product = fetchedProducts.find(p => {
            const productId = typeof p._id === "object" && "$oid" in p._id ? p._id.$oid : p._id;
            return productId === item.productId;
          });
          const originalPrice = product?.price || item.price;
          return acc + (originalPrice * item.quantity);
        }, 0);

        const shippingDetails = selectedAddress ? {
          fullName: selectedAddress.name || '',
          phone: selectedAddress.phone || '',
          email: formData.email || user?.email || 'customer@example.com',
          address: `${selectedAddress.address || ''}, ${selectedAddress.locality || ''}${selectedAddress.landmark ? `, Near ${selectedAddress.landmark}` : ''}`,
          city: selectedAddress.city || '',
          state: selectedAddress.state || '',
          district: selectedAddress.city || selectedAddress.state || '',
          deliveryNote: formData.deliveryNote || '',
          country: "India",
          pincode: selectedAddress.pincode || '',
          addressType: selectedAddress.addressType || 'Home'
        } : {
          fullName: formData.fullName || '',
          phone: formData.phone || '',
          email: formData.email || user?.email || 'customer@example.com',
          address: formData.address || '',
          city: formData.city || '',
          state: formData.state || '',
          district: formData.district || formData.city || '',
          deliveryNote: formData.deliveryNote || '',
          country: formData.country || 'India'
        };

        const buyerState = selectedAddress?.state || formData.state;
        const firstOrderItem = items[0];
        const sellerState = firstOrderItem ? sellerStates[firstOrderItem.sellerEmail] : null;

        const isIntrastate = buyerState && sellerState && buyerState === sellerState;

        let cgst = 0, sgst = 0, igst = 0;
        if (isIntrastate) {
          cgst = orderTaxAmount / 2;
          sgst = orderTaxAmount / 2;
        } else {
          igst = orderTaxAmount;
        }

        const orderData = {
          userId: user?._id,
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            price: item.price,
            sellerEmail: item.sellerEmail,
            sellerName: item.sellerName,
            color: Array.isArray(item.color) ? item.color[0] : (item.color || ""),
            size: Array.isArray(item.size) ? item.size[0] : (item.size || ""),
            name: item.name || "",
            productImage: item.productImages || [],
            innerSlug: item.innerSlug || "",
            innerSubSlug: item.innerSubSlug || "",
          })),
          totalAmount: discountedAmount,
          originalAmount: originalSellerAmount,
          totalPrice: discountedAmount,
          discount: sellerDiscount,
          taxAmount: orderTaxAmount,
          cgst: cgst,
          sgst: sgst,
          igst: igst,
          taxType: isIntrastate ? "INTRASTATE" : "INTERSTATE",
          taxRegion: "IN",
          shippingCost: shipping,
          deliveryCharges: shiprocketCharges,
          deliveryGST: roundOff(shippingTaxAmount),
          grandTotal,
          status: "Processing",
          orderDate: new Date().toISOString(),
          shippingDetails: {
            fullName: shippingDetails.fullName,
            phone: shippingDetails.phone,
            email: shippingDetails.email || user?.email || 'customer@example.com',
            address: shippingDetails.address,
            city: shippingDetails.city,
            district: shippingDetails.district,
            deliveryNote: shippingDetails.deliveryNote || 'No special instructions',
            country: shippingDetails.country,
            state: buyerState,
            pincode: selectedAddress?.pincode || addressFormData.pincode || '',
            gstin: selectedAddress?.gstin || addressFormData.gstin || '',
            pan: selectedAddress?.pan || addressFormData.pan || ''
          },
          deliveryNote: shippingDetails.deliveryNote || 'No special instructions',
          paymentMethod,
          transactionId: null,
        };

        const response = await axios.post(
          `${process.env.NEXT_PUBLIC_API_URL}/checkout`,
          orderData,
          {
            withCredentials: true,
          }
        );

        return response.data;
      });

      await Promise.all(orderPromises);

      if (typeof window !== "undefined" && window.gtag) {
        const cartTotal = cartItems.reduce(
          (acc, item) => acc + item.price * item.quantity,
          0
        );

        const uniqueSellers = new Set(
          cartItems.map((item) => item.sellerEmail)
        );
        let totalShipping = 0;

        uniqueSellers.forEach((sellerEmail) => {
          const sellerItems = cartItems.filter(
            (item) => item.sellerEmail === sellerEmail
          );

          const firstItem = sellerItems[0];
          const product = fetchedProducts.find((p) => {
            const productId =
              typeof p._id === "object" && "$oid" in p._id ? p._id.$oid : p._id;
            return productId === firstItem.productId;
          });

          if (product) {
            const matchedCharge = product.deliveryCharges?.find(
              (dc) =>
                dc.division?.toLowerCase() ===
                formData.state.toLowerCase() &&
                dc.district?.toLowerCase() === formData.district.toLowerCase()
            );

            totalShipping +=
              matchedCharge?.charge ?? product.defaultDeliveryCharge ?? 0;
          }
        });

        window.gtag("event", "purchase", {
          transaction_id: Date.now().toString(),
          value: cartTotal + totalShipping,
          currency: "INR",
          shipping: totalShipping,
          items: cartItems.map((item) => ({
            item_id: item.productId,
            item_name: item.name,
            price: item.price,
            quantity: item.quantity,
            item_brand: item.sellerName,
          })),
        });
      }

      localStorage.removeItem("cart");
      localStorage.removeItem('appliedCoupons');
      localStorage.removeItem('totalDiscount');
      window.dispatchEvent(new Event("cartUpdated"));
      router.replace("/order-history");
      toast.success("✅ All orders placed successfully!");
    } catch (error: any) {

      if (error.response?.status === 401) {
        toast.error("Session expired. Please log in again.");
        router.push("/login");
      } else {
        const errorMessage = error.response?.data?.message || error.response?.data?.error || "Order failed. Please try again.";
        toast.error(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    async function fetchProducts() {
      const productIds = [...new Set(cartItems.map((item) => item.productId))];

      const productsData = await Promise.all(
        productIds.map(
          (id) =>
            fetch(`${process.env.NEXT_PUBLIC_API_URL}/product/details/${id}`)
              .then((res) => res.json())
              .then((data) => data?.data)
        )
      );

      const validProducts = productsData.filter(Boolean);
      setFetchedProducts(validProducts);

      // Keep cartItems in sync with live product prices from database
      setCartItems((prevItems) => {
        let hasPriceChanged = false;
        const synced = prevItems.map((cartItem) => {
          const liveProd = validProducts.find((p: any) => {
            const pId = typeof p._id === "object" && "$oid" in p._id ? p._id.$oid : p._id;
            return pId === cartItem.productId;
          });
          if (liveProd) {
            let correctPrice = liveProd.finalPrice ?? liveProd.discountPrice ?? liveProd.price;
            if (Array.isArray(liveProd.variants) && liveProd.variants.length > 0) {
              const matchedVariant = liveProd.variants.find((v: any) => {
                const colorOk = !cartItem.color || (Array.isArray(v.color) && v.color.includes(cartItem.color)) || v.color === cartItem.color;
                const sizeOk = !cartItem.size || (Array.isArray(v.size) && v.size.includes(cartItem.size)) || v.size === cartItem.size;
                return colorOk && sizeOk;
              }) || liveProd.variants[0];
              correctPrice = matchedVariant.finalprice ?? matchedVariant.price ?? matchedVariant.baseprice ?? correctPrice;
            }
            if (typeof correctPrice === "number" && correctPrice > 0 && Math.abs(correctPrice - cartItem.price) > 0.01) {
              hasPriceChanged = true;
              return { ...cartItem, price: correctPrice, originalPrice: liveProd.price || correctPrice };
            }
          }
          return cartItem;
        });

        if (hasPriceChanged) {
          try {
            localStorage.setItem("cart", JSON.stringify(synced));
          } catch {}
          return synced;
        }
        return prevItems;
      });

      const productSellerStates: { [key: string]: string } = {};
      validProducts.forEach(product => {
        if (product.sellerEmail && product.sellerState) {
          productSellerStates[product.sellerEmail] = product.sellerState;
        }
      });

      const uniqueSellerEmails = [...new Set(cartItems.map(item => item.sellerEmail))];
      const sellerStatePromises = uniqueSellerEmails.map(async (email) => {
        try {
          let response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/seller/by-email/${email}`);

          if (!response.ok) {
            response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/seller/profile/${email}`);
          }

          if (!response.ok) {
            response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/sellers/${email}`);
          }

          if (response.ok) {
            const data = await response.json();

            const state = data?.data?.brand?.address?.state ||
              data?.data?.address?.state ||
              data?.brand?.address?.state ||
              data?.address?.state ||
              data?.state;

            return { email, state };
          } else {
            return { email, state: null };
          }
        } catch (error) {
          return { email, state: null };
        }
      });

      const sellerStateResults = await Promise.all(sellerStatePromises);

      const stateMap: { [key: string]: string } = {};

      Object.keys(productSellerStates).forEach(email => {
        stateMap[email] = productSellerStates[email];
      });

      sellerStateResults.forEach(result => {
        if (result.state) {
          stateMap[result.email] = result.state;
        }
      });

      setSellerStates(stateMap);
      setSellerStatesFetched(true);

      const correctedCartItems = cartItems.map(item => {
        const product = productsData.find(p => p._id === item.productId);
        if (product?.variants) {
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

            if (correctPrice && correctPrice !== item.price) {
              return { ...item, price: correctPrice };
            }
          }
        }
        return item;
      });

      setCartItems(correctedCartItems);
      localStorage.setItem("cart", JSON.stringify(correctedCartItems));
    }

    if (cartItems.length > 0 && !sellerStatesFetched) {
      fetchProducts();
    } else if (cartItems.length === 0) {
      setFetchedProducts([]);
      setSellerStatesFetched(false);
    }
  }, [cartItems.length, sellerStatesFetched]);

  useEffect(() => {
    const currentOrderVal = discountedTotal > 0 ? discountedTotal : totalAmount;
    if (cartItems.length === 0 || currentOrderVal <= 0) {
      setShippingCost(0);
      setSingleShipping(0);
      return;
    }

    const defaultShipping = shippingFeeForOrder(currentOrderVal);
    setShippingCost(defaultShipping);
    setSingleShipping(defaultShipping);
  }, [discountedTotal, totalAmount, cartItems.length]);

  useEffect(() => {
    const uniqueSellers = new Set(cartItems.map((item) => item.sellerEmail));
    const isMultipleSellers = uniqueSellers.size > 1;

    const upiId = isMultipleSellers
      ? "admin@upi"
      : sellerUpiId || "example@upi";

    setFinalUpiId(upiId);
    setIsMultipleSellers(isMultipleSellers);
  }, [cartItems, sellerUpiId]);

  const handleCopy = () => {
    navigator.clipboard.writeText(finalUpiId);
    setCopied(true);

    setTimeout(() => {
      setCopied(false);
    }, 1500);
  };

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) {
      setCouponError("Please enter a coupon code.");
      setCouponSuccess("");
      return;
    }

    try {
      const trimmedCode = couponCode.trim().toUpperCase();
      const grossOrderTotal = roundOff(totalAmount + taxAmount + shippingCost + shiprocketCharges);

      let resolvedUserId: string | undefined = undefined;
      try {
        const storedUser = typeof window !== 'undefined' ? localStorage.getItem("user") : null;
        if (storedUser) {
          const parsed = JSON.parse(storedUser);
          resolvedUserId = parsed._id || parsed.id;
        }
      } catch {}

      // 1. Try Global / Cart-level coupon first (e.g. DIWALI300)
      try {
        const globalRes = await axios.post(
          `${process.env.NEXT_PUBLIC_API_URL}/coupon/apply`,
          {
            code: trimmedCode,
            totalAmount: grossOrderTotal,
            userId: resolvedUserId,
          }
        );

        if (globalRes.data.success && !globalRes.data.data.productId) {
          const coupon = globalRes.data.data;
          const discount = coupon.discountType === 'percentage'
            ? (grossOrderTotal * coupon.discountValue) / 100
            : Math.min(coupon.discountValue, grossOrderTotal);

          const newCoupons = {
            __global__: coupon
          };
          setAppliedCoupons(newCoupons);
          setTotalDiscount(discount);
          localStorage.setItem('appliedCoupons', JSON.stringify(newCoupons));
          localStorage.setItem('totalDiscount', discount.toString());
          setCouponError("");
          setCouponSuccess(`Coupon ${coupon.code} applied successfully! Saved ₹${discount.toFixed(2)}`);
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

      // 2. Fall back to individual product coupon matching
      let couponApplied = false;

      for (const item of cartItems) {
        if (appliedCoupons[item.productId]) continue;

        try {
          const response = await axios.post(
            `${process.env.NEXT_PUBLIC_API_URL}/coupon/apply`,
            {
              code: trimmedCode,
              productId: item.productId,
              totalAmount: grossOrderTotal,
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
            setCouponSuccess(`Coupon applied successfully! Saved ₹${discount.toFixed(2)}`);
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

  const handleRemoveCoupon = () => {
    setAppliedCoupons({});
    setTotalDiscount(0);
    localStorage.removeItem('appliedCoupons');
    localStorage.removeItem('totalDiscount');
    setCouponSuccess("");
    setCouponError("");
  };

  const validateGSTIN = (gstin: string): boolean => {
    if (!gstin || gstin.length !== 15) return false;
    const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
    return gstinRegex.test(gstin);
  };

  const verifyGSTIN = async (gstin: string) => {
    if (!gstin || gstin.length !== 15) {
      setGstinValid(false);
      return;
    }

    if (!validateGSTIN(gstin)) {
      setGstinValid(false);
      return;
    }

    setGstinVerifying(true);
    try {
      setGstinValid(true);
    } catch (error) {
      setGstinValid(false);
    } finally {
      setGstinVerifying(false);
    }
  };

  const finalAmountPayable = discountedTotal + taxAmount + shippingCost + shiprocketCharges;
  const codDisabled = true;

  useEffect(() => {
    if (paymentMethod === "cod") {
      setPaymentMethod("online");
    }
  }, [paymentMethod]);

  return (
    <div className="container mx-auto px-4 py-10 max-w-6xl min-h-[600px]">
      <OptimizedBannerManager type={BannerType.CHECKOUT} />

      <h1 className="text-4xl font-bold text-center mb-10 text-gray-800">
        Checkout
      </h1>

      {loading ? (
        <CheckoutSkeleton />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-white p-8 rounded-xl shadow-md border border-gray-200">
              <div className="mb-6">
                <h2 className="text-2xl font-semibold text-gray-700">
                  <User className="inline-block w-6 h-6 mr-2 text-blue-500" />
                  Shipping Information
                </h2>
              </div>

              <SavedAddressesList
                addresses={addresses as any}
                selectedAddress={selectedAddress as any}
                onSelectAddress={handleAddressSelect}
                onEditAddress={handleEditAddress}
                onDeleteAddress={handleDeleteAddress}
              />

              <div>
                <h3 className="text-lg font-semibold mb-2">
                  {editingAddress ? 'Edit Address' : 'Add New Address'}
                </h3>
              </div>
              <form onSubmit={handleAddressSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={addressFormData.name}
                    onChange={(e) => setAddressFormData({ ...addressFormData, name: e.target.value })}
                    onBlur={() => {
                      if (addressFormData.name.trim().length >= 2 && addressFormData.phone) {
                        const digits = addressFormData.phone.replace(/\D/g, '').slice(-10);
                        saveStoredCustomerContact({
                          name: addressFormData.name.trim(),
                          phone: digits,
                          email: formData.email,
                        });
                        identifyContact({
                          name: addressFormData.name.trim(),
                          phone: digits,
                          email: formData.email,
                        });
                      }
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="OPTIMA CONNECT PVT. LTD."
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">Phone *</label>
                    <input
                      type="tel"
                      required
                      value={addressFormData.phone}
                      onChange={(e) => {
                        const val = e.target.value;
                        setAddressFormData({ ...addressFormData, phone: val });
                        const digits = val.replace(/\D/g, '').slice(-10);
                        if (digits.length === 10) {
                          saveStoredCustomerContact({
                            name: addressFormData.name,
                            phone: digits,
                            email: formData.email,
                          });
                          identifyContact({
                            name: addressFormData.name,
                            phone: digits,
                            email: formData.email,
                          });
                        }
                      }}
                      onBlur={() => {
                        const digits = addressFormData.phone.replace(/\D/g, '').slice(-10);
                        if (digits.length === 10) {
                          saveStoredCustomerContact({
                            name: addressFormData.name,
                            phone: digits,
                            email: formData.email,
                          });
                          identifyContact({
                            name: addressFormData.name,
                            phone: digits,
                            email: formData.email,
                          });
                        }
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="9818230418"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">Pincode *</label>
                    <input
                      type="text"
                      required
                      value={addressFormData.pincode}
                      onChange={(e) => setAddressFormData({ ...addressFormData, pincode: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="201007"
                    />
                  </div>
                </div>

                <div className="border-t pt-4 mt-4">
                  <h4 className="text-md font-semibold text-gray-700 mb-3">Business Information (Optional)</h4>

                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">Company Name</label>
                    <input
                      type="text"
                      value={addressFormData.companyName || ''}
                      onChange={(e) => setAddressFormData({ ...addressFormData, companyName: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Your Company Name"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">GSTIN</label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <input
                            type="text"
                            value={addressFormData.gstin || ''}
                            onChange={(e) => {
                              const value = e.target.value.toUpperCase();
                              setAddressFormData({ ...addressFormData, gstin: value });
                              setGstinValid(null);
                            }}
                            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 ${gstinValid === true ? 'border-green-500 focus:ring-green-500' :
                              gstinValid === false ? 'border-red-500 focus:ring-red-500' :
                                'border-gray-300 focus:ring-blue-500'
                              }`}
                            placeholder="22AAAAA0000A1Z5"
                            maxLength={15}
                          />
                          {gstinVerifying && (
                            <div className="absolute right-3 top-3">
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                            </div>
                          )}
                          {gstinValid === true && (
                            <div className="absolute right-3 top-3 text-green-600">
                              <Check size={16} />
                            </div>
                          )}
                          {gstinValid === false && addressFormData.gstin && (
                            <div className="absolute right-3 top-3 text-red-600">
                              <X size={16} />
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => verifyGSTIN(addressFormData.gstin || '')}
                          disabled={!addressFormData.gstin || addressFormData.gstin.length !== 15 || gstinVerifying}
                          className="px-3 py-2 bg-green-600 text-white text-xs rounded-md hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                        >
                          {gstinVerifying ? 'Verifying...' : 'Verify'}
                        </button>
                      </div>
                      {gstinValid === false && addressFormData.gstin && (
                        <p className="text-xs text-red-500 mt-1">Invalid GSTIN format</p>
                      )}
                      {gstinValid === true && (
                        <p className="text-xs text-green-600 mt-1">Valid GSTIN format</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-600 mb-1">PAN</label>
                      <input
                        type="text"
                        value={addressFormData.pan || ''}
                        onChange={(e) => setAddressFormData({ ...addressFormData, pan: e.target.value.toUpperCase() })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="ABCDE1234F"
                        maxLength={10}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Locality *</label>
                  <input
                    type="text"
                    required
                    value={addressFormData.locality}
                    onChange={(e) => setAddressFormData({ ...addressFormData, locality: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Sector 15"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">Address *</label>
                  <textarea
                    required
                    rows={3}
                    value={addressFormData.address}
                    onChange={(e) => setAddressFormData({ ...addressFormData, address: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Plot no. 11, Kharsa No. 921"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">City/District *</label>
                    <select
                      required
                      value={addressFormData.city}
                      onChange={(e) => setAddressFormData({ ...addressFormData, city: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      disabled={loadingDistricts || !addressFormData.state}
                    >
                      <option value="">{loadingDistricts ? 'Loading cities...' : 'Select a city'}</option>
                      {districts.map(city => (
                        <option key={city} value={city}>{city}</option>
                      ))}
                    </select>
                    {!addressFormData.state && (
                      <p className="text-xs text-gray-500 mt-1">Please select a state first.</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">State *</label>
                    <select
                      required
                      value={addressFormData.state}
                      onChange={(e) => {
                        const newState = e.target.value;
                        setAddressFormData({ ...addressFormData, state: newState, city: '' });
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select a state</option>
                      {states.map(state => (
                        <option key={state} value={state}>{state}</option>
                      ))}
                    </select>
                    {!addressFormData.state && (
                      <p className="text-xs text-red-500 mt-1">State is required.</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">Landmark (Optional)</label>
                    <input
                      type="text"
                      value={addressFormData.landmark}
                      onChange={(e) => setAddressFormData({ ...addressFormData, landmark: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">Alternate Phone (Optional)</label>
                    <input
                      type="tel"
                      value={addressFormData.alternatePhone}
                      onChange={(e) => setAddressFormData({ ...addressFormData, alternatePhone: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-2">Address Type</label>
                  <div className="flex gap-4">
                    <label className="flex items-center">
                      <input
                        type="radio"
                        value="Home"
                        checked={addressFormData.addressType === 'Home'}
                        onChange={(e) => setAddressFormData({ ...addressFormData, addressType: e.target.value as 'Home' | 'Work' })}
                        className="mr-2"
                      />
                      Home
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        value="Work"
                        checked={addressFormData.addressType === 'Work'}
                        onChange={(e) => setAddressFormData({ ...addressFormData, addressType: e.target.value as 'Home' | 'Work' })}
                        className="mr-2"
                      />
                      Work
                    </label>
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400"
                  >
                    {loading ? 'Saving...' : 'SAVE'}
                  </button>
                  <button
                    type="button"
                    onClick={resetAddressForm}
                    className="flex-1 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
                  >
                    CANCEL
                  </button>
                </div>
              </form>

            </div>

            <div className="bg-white p-8 rounded-xl shadow-md border border-gray-200">
              <h2 className="text-2xl font-semibold text-gray-700 mb-6">
                <ShoppingCart className="inline-block w-6 h-6 mr-2 text-green-600" />
                Order Summary
              </h2>

              <div className="space-y-5">
                {cartItems.length > 0 ? (
                  cartItems.map((item) => (
                    <div
                      key={item.productId}
                      className="flex justify-between items-center bg-gray-50 p-4 rounded-lg"
                    >
                      <div className="flex items-center gap-4">
                        <Image
                          src={getOptimizedImageUrl(item.productImages[0], '400') || item.productImages[0]}
                          alt={item.name ? `${item.name} order item` : "Order item"}
                          title={item.name ? `${item.name} order item` : "Order item"}
                          width={60}
                          height={60}
                          className="rounded-lg object-contain border border-gray-200"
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
                            }
                          }}
                        />
                        <div>
                          <h4 className="font-medium text-gray-800">
                            {item.name}
                            {(item.innerSlug || item.innerSubSlug) && (
                              <span className="text-sm text-gray-500 font-normal">
                                ({[item.innerSlug, item.innerSubSlug].filter(Boolean).join(', ')})
                              </span>
                            )}
                          </h4>
                          <div className="flex items-center gap-4 text-sm text-gray-500">
                            {item.color && (
                              <div className="flex items-center gap-2">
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
                              <div>
                                Size: <span className="uppercase">
                                  {Array.isArray(item.size) ? item.size[0] : item.size}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <p className="font-medium text-gray-700">
                          {item.quantity} x ₹{formatPrice(item.price)}
                        </p>
                      </div>

                      <button
                        onClick={() => handleRemoveItem(item.productId)}
                        aria-label="Remove item from cart"
                        className="text-red-500 hover:text-red-700"
                      >
                        <X size={20} />
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500">
                    No items in the cart.
                  </p>
                )}
              </div>

              <div className="mt-6">
                <h3 className="text-lg font-semibold text-gray-700 mb-2">
                  Have a coupon code?
                </h3>

                {/* Diwali Welcome Offer Nudge Card */}
                {Object.keys(appliedCoupons).length === 0 && (
                  <div className="mb-3 p-3 bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 border border-orange-200 rounded-lg">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 text-xs font-bold text-orange-900">
                          <span>🪔</span>
                          <span>Diwali Welcome Offer: ₹300 OFF</span>
                          <span className="bg-orange-100 text-orange-700 font-mono text-[10px] px-1.5 py-0.5 rounded border border-orange-300">
                            DIWALI300
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-600 mt-0.5">
                          Applicable on Total Order Amount &gt; ₹4,999
                        </p>
                      </div>
                      {roundOff(totalAmount + taxAmount + shippingCost + shiprocketCharges) > 4999 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setCouponCode("DIWALI300");
                            setTimeout(() => {
                              const btn = document.getElementById("apply-coupon-btn");
                              btn?.click();
                            }, 50);
                          }}
                          className="px-3 py-1 bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold rounded shadow-xs transition shrink-0 cursor-pointer"
                        >
                          Apply ₹300 OFF
                        </button>
                      ) : (
                        <span className="text-[11px] text-orange-700 font-medium">
                          Add ₹{formatPrice(Math.max(0, 5000 - roundOff(totalAmount + taxAmount + shippingCost + shiprocketCharges)))} more
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {Object.keys(appliedCoupons).length > 0 && (
                  <div className="mb-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-green-800">
                        Applied: {Object.values(appliedCoupons)[0]?.code}
                      </span>
                      <button
                        onClick={handleRemoveCoupon}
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
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-l-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                    disabled={Object.keys(appliedCoupons).length > 0}
                  />
                  <button
                    id="apply-coupon-btn"
                    onClick={handleApplyCoupon}
                    disabled={Object.keys(appliedCoupons).length > 0}
                    className="px-5 py-2 bg-blue-500 text-white font-semibold rounded-r-lg hover:bg-blue-600 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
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

              <CheckoutPriceDetails
                cartItems={cartItems as any}
                totalAmount={totalAmount}
                discountedTotal={discountedTotal}
                totalDiscount={totalDiscount}
                taxAmount={taxAmount}
                shippingCost={shippingCost}
                shiprocketCharges={shiprocketCharges}
                buyerState={selectedAddress?.state || formData.state}
                sellerStates={sellerStates}
                fetchedProducts={fetchedProducts as any}
              />

              <div className="mt-6">
                <h3 className="text-lg font-semibold text-gray-700 mb-2">
                  Payment Method
                </h3>

                <div className="space-y-3">
                  <div
                    onClick={() => {
                      toast.error("Cash on Delivery is not available at your location. Please choose an online payment method.");
                      setPaymentMethod("online");
                    }}
                    className="relative flex items-start gap-3 p-3.5 rounded-lg border border-red-200 bg-red-50/60 cursor-pointer transition hover:bg-red-50"
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="cod"
                      checked={false}
                      disabled={true}
                      readOnly
                      className="mt-1 accent-blue-600 cursor-pointer"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-800">Cash on Delivery (COD)</span>
                        <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-red-100 text-red-700 border border-red-200">
                          Unavailable
                        </span>
                      </div>
                      <p className="text-xs text-red-600 mt-1">
                        Cash on Delivery is not available at your location. Please pay online using Card, UPI, or Net Banking.
                      </p>
                    </div>
                  </div>

                  <label className="flex items-center gap-3 p-3.5 rounded-lg border-2 border-blue-600 bg-blue-50/40 cursor-pointer transition">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="online"
                      checked={paymentMethod === "online"}
                      onChange={() => {
                        setPaymentMethod("online");
                        setCodOtpStep("idle");
                        setCodOtpInput("");
                      }}
                      className="accent-blue-600"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-gray-900">Card / UPI / Net Banking / QR</span>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-green-100 text-green-700 border border-green-200">
                          Available & Recommended
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 mt-0.5">
                        Instant, safe & secure checkout powered by HDFC SmartGateway
                      </p>
                    </div>
                  </label>
                </div>

                {paymentMethod === "online" && (
                  <div className="mt-4">
                    <Payment
                      amount={roundOff(discountedTotal + taxAmount + shippingCost + shiprocketCharges)}
                      customerDetails={{
                        name: selectedAddress?.name || formData.fullName,
                        email: formData.email,
                        phone: selectedAddress?.phone || formData.phone,
                        address: selectedAddress?.address || formData.address,
                        city: selectedAddress?.city || formData.city,
                        state: selectedAddress?.state || formData.state,
                        pincode: selectedAddress?.pincode || formData.pincode,
                      }}
                      orderDetails={{
                        orderId: `ORDER_${Date.now()}`,
                        description: `Order for ${cartItems.length} items`,
                      }}
                      validateBeforePay={() => {
                        if (!cartItems || cartItems.length === 0) {
                          return "Your cart is empty.";
                        }
                        if (!selectedAddress && addresses.length > 0) {
                          return "Please select a delivery address.";
                        }
                        const currentShippingDetails = selectedAddress ? {
                          fullName: selectedAddress.name,
                          phone: selectedAddress.phone,
                          state: selectedAddress.state,
                          city: selectedAddress.city,
                          address: selectedAddress.address,
                          pincode: selectedAddress.pincode
                        } : formData;
                        if (!currentShippingDetails.fullName || !currentShippingDetails.phone ||
                          !currentShippingDetails.state || !currentShippingDetails.city ||
                          !currentShippingDetails.address ||
                          (selectedAddress && !currentShippingDetails.pincode)) {
                          return "Please fill in all required delivery information including pincode.";
                        }
                        return null;
                      }}
                      createPendingOrder={async () => {
                        if (!authUser) {
                          throw new Error("Your session has expired. Please log in again and retry.");
                        }

                        const payloads = buildSellerOrderPayloads();
                        if (payloads.length === 0) {
                          throw new Error("Your cart appears to be empty. Please refresh and try again.");
                        }

                        // Store complete checkout payload for backup
                        localStorage.setItem("pendingCheckoutPayloads", JSON.stringify(payloads));

                        const createdOrderIds: string[] = [];
                        let totalServerGrandTotal = 0;
                        for (const orderData of payloads) {
                          const payloadToSend = {
                            ...orderData,
                            status: "Pending",
                            adminPaymentStatus: "pending",
                            paymentMethod: "hdfc",
                          };

                          const csrfToken = getClientCsrfToken();
                          const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/checkout`, {
                            method: "POST",
                            credentials: "include",
                            headers: {
                              "Content-Type": "application/json",
                              ...(csrfToken ? { "X-CSRF-Token": decodeURIComponent(csrfToken) } : {}),
                            },
                            body: JSON.stringify(payloadToSend),
                          });

                          if (!response.ok) {
                            const errData = await response.json().catch(() => ({}));
                            throw new Error(errData.message || "Failed to initialize order. Please try again.");
                          }

                          const resData = await response.json();
                          const createdId = resData.data?._id || resData.data?.id;
                          if (createdId) {
                            createdOrderIds.push(createdId.toString());
                          }
                          const orderGrandTotal = Number(resData.data?.grandTotal ?? resData.data?.totalAmount);
                          if (Number.isFinite(orderGrandTotal) && orderGrandTotal > 0) {
                            totalServerGrandTotal += orderGrandTotal;
                          }
                        }

                        if (createdOrderIds.length === 0) {
                          throw new Error("Failed to create order record. Please try again.");
                        }

                        const primaryOrderId = createdOrderIds[0];
                        const additionalOrderIds = createdOrderIds.slice(1);

                        localStorage.setItem("pendingOrderIds", JSON.stringify(createdOrderIds));

                        return {
                          orderId: primaryOrderId,
                          additionalOrderIds: additionalOrderIds.length > 0 ? additionalOrderIds : undefined,
                          serverAmount: totalServerGrandTotal > 0 ? totalServerGrandTotal : undefined,
                        };
                      }}
                      onSuccess={async (paymentData) => {
                        try {
                          console.log('Payment data received:', paymentData);

                          const orderId = paymentData.order_id || paymentData.id;

                          if (!orderId) {
                            toast.error('Payment completed but order ID not found. Please contact support.');
                            return;
                          }

                          const csrfToken = getClientCsrfToken();
                          const verifyResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/payment/verify-and-update`, {
                            method: 'POST',
                            credentials: 'include',
                            headers: {
                              'Content-Type': 'application/json',
                              ...(csrfToken ? { 'X-CSRF-Token': decodeURIComponent(csrfToken) } : {}),
                            },
                            body: JSON.stringify({
                              order_id: orderId
                            }),
                          });

                          const verifyResult = await verifyResponse.json();

                          if (verifyResult.success && verifyResult.data?.paymentResult?.isValid) {
                            const mockPaymentData = {
                              gateway_order_id: orderId,
                              gateway_payment_id: paymentData.payment_id || orderId,
                              gateway_signature: 'verified'
                            };

                            await handleHdfcOrder(mockPaymentData);

                            toast.success('✅ Payment successful! Your order has been confirmed. Redirecting...');

                            setTimeout(() => {
                              router.replace('/order-history');
                            }, 2000);
                          } else {
                            const mockPaymentData = {
                              gateway_order_id: orderId,
                              gateway_payment_id: paymentData.payment_id || orderId,
                              gateway_signature: 'pending_verification'
                            };

                            await handleHdfcOrder(mockPaymentData);

                            toast.success('✅ Payment successful! Your order has been placed.');

                            setTimeout(() => {
                              router.replace('/order-history');
                            }, 2000);
                          }
                        } catch (error) {
                          console.error('Payment processing error:', error);
                          toast.error('Payment completed but there was an error processing your order. Please contact support.');
                        }
                      }}
                      onError={(error) => {
                        toast.error(error?.message || 'Payment failed. Please try again.');
                      }}
                    />
                  </div>
                )}
              </div>

              {paymentMethod !== "online" && (
                <>
                  {paymentMethod === "cod" &&
                    (discountedTotal + taxAmount + shippingCost + shiprocketCharges) > COD_OTP_THRESHOLD &&
                    codOtpStep === "sent" && (
                      <div className="mt-4 space-y-2">
                        <label className="block text-sm font-medium text-gray-700">
                          Enter the OTP sent to your registered phone number
                        </label>
                        <input
                          type="text"
                          value={codOtpInput}
                          onChange={(e) => setCodOtpInput(e.target.value)}
                          maxLength={6}
                          placeholder="6-digit OTP"
                          className="w-full p-3 border border-gray-300 rounded-md"
                        />
                      </div>
                    )}

                  <button
                    onClick={handlePlaceOrderClick}
                    className="mt-6 w-full py-4 rounded-md bg-blue-600 text-white font-semibold hover:bg-blue-700 transition disabled:bg-gray-400 text-lg"
                    disabled={loading || codOtpLoading}
                  >
                    {loading || codOtpLoading
                      ? codOtpStep === "sent" ? "Confirming OTP..." : "Placing Order..."
                      : paymentMethod === "cod" &&
                        (discountedTotal + taxAmount + shippingCost + shiprocketCharges) > COD_OTP_THRESHOLD &&
                        codOtpStep === "idle"
                        ? "Send OTP to Confirm Order"
                        : paymentMethod === "cod" &&
                          (discountedTotal + taxAmount + shippingCost + shiprocketCharges) > COD_OTP_THRESHOLD &&
                          codOtpStep === "sent"
                          ? "Confirm OTP & Place Order"
                          : `Pay ₹${formatPrice(roundOff(discountedTotal + taxAmount + shippingCost + shiprocketCharges))} & Place Order`}
                  </button>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default CheckoutPage;
