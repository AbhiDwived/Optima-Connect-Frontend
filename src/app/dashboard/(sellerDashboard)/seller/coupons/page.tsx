"use client";

import { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import { Plus, Edit, Trash2, Percent } from "lucide-react";
import axios from "axios";
import { formatDateTime } from "@/lib/utils/date";

interface Product {
  _id: string;
  name: string;
  price: number;
}

interface Coupon {
  _id: string;
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  productId: Product | null;
  isActive: boolean;
  usageLimit?: number;
  usedCount: number;
  startsAt?: string;
  expiresAt?: string;
}

export default function CouponsPage() {
  const user = useSelector((state: RootState) => state.auth.user);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [discountType, setDiscountType] = useState<"percentage" | "fixed">("percentage");
  const [discountValue, setDiscountValue] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);

  useEffect(() => {
    if (user?._id) {
      fetchCoupons();
      fetchProducts();
    }
  }, [user]);

  const fetchCoupons = async () => {
    try {
      const response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/coupon/seller/${user?._id}`, {
        withCredentials: true,
      });
      setCoupons(response.data.data || []);
    } catch (error) {

    }
  };

  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/product/seller/${user?.email}`);
      setProducts(response.data.data?.products || []);
    } catch (error) {

    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const couponData = {
        code: couponCode.toUpperCase(),
        discountType,
        discountValue: parseFloat(discountValue),
        productId: selectedProduct,
        sellerId: user?._id,
        startsAt: startDate ? new Date(startDate).toISOString() : undefined,
        expiresAt: endDate ? new Date(endDate).toISOString() : undefined,
      };

      if (editingCoupon) {
        await axios.put(`${process.env.NEXT_PUBLIC_API_URL}/coupon/${editingCoupon._id}`, couponData, {
          withCredentials: true,
        });
      } else {
        await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/coupon`, couponData, {
          withCredentials: true,
        });
      }

      setShowModal(false);
      setCouponCode("");
      setDiscountValue("");
      setSelectedProduct("");
      setStartDate("");
      setEndDate("");
      setEditingCoupon(null);
      fetchCoupons();
    } catch (error) {

    } finally {
      setLoading(false);
    }
  };

  const handleEditCoupon = (coupon: Coupon) => {
    setEditingCoupon(coupon);
    setSelectedProduct(coupon.productId?._id || "");
    setCouponCode(coupon.code);
    setDiscountType(coupon.discountType);
    setDiscountValue(coupon.discountValue.toString());
    setShowModal(true);
  };

  const handleDeleteCoupon = async (couponId: string) => {
    if (!confirm('Are you sure you want to delete this coupon?')) return;
    
    try {
      await axios.delete(`${process.env.NEXT_PUBLIC_API_URL}/coupon/${couponId}`, {
        withCredentials: true,
      });
      fetchCoupons();
    } catch (error) {

    }
  };

  const calculateDiscountedPrice = (originalPrice: number, coupon: Coupon) => {
    if (coupon.discountType === "percentage") {
      return originalPrice - (originalPrice * coupon.discountValue) / 100;
    } else {
      return originalPrice - coupon.discountValue;
    }
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Discount Coupons</h1>
        <button
          onClick={() => setShowModal(true)}
          className="bg-[#F6550C] text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-orange-600 transition"
        >
          <Plus size={20} />
          Create Coupon
        </button>
      </div>

      <div className="grid gap-4">
        {coupons.map((coupon) => (
          <div key={coupon._id} className="bg-white p-6 rounded-lg shadow-md border">
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <div className="bg-[#F6550C]/10 p-2 rounded-lg">
                    <Percent className="text-[#F6550C]" size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg">{coupon.code}</h3>
                    <p className="text-gray-600">{coupon.productId?.name || "Product unavailable"}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                  <div>
                    <p className="text-sm text-gray-500">Original Price</p>
                    <p className="font-semibold">₹{coupon.productId?.price ?? "-"}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Discount</p>
                    <p className="font-semibold text-[#F6550C]">
                      {coupon.discountType === "percentage"
                        ? `${coupon.discountValue}%`
                        : `₹${coupon.discountValue}`}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Final Price</p>
                    <p className="font-semibold text-green-600">
                      {coupon.productId
                        ? `₹${calculateDiscountedPrice(coupon.productId.price, coupon).toFixed(2)}`
                        : "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Status</p>
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      coupon.isActive ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                    }`}>
                      {coupon.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>
                
                {(coupon.startsAt || coupon.expiresAt) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3 pt-3 border-t border-gray-100">
                    {coupon.startsAt && (
                      <div>
                        <p className="text-sm text-gray-500">Start Time</p>
                        <p className="text-sm font-medium">
                          {formatDateTime(coupon.startsAt)}
                        </p>
                      </div>
                    )}
                    {coupon.expiresAt && (
                      <div>
                        <p className="text-sm text-gray-500">End Time</p>
                        <p className="text-sm font-medium">
                          {formatDateTime(coupon.expiresAt)}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
              
              <div className="flex gap-2">
                <button 
                  onClick={() => handleEditCoupon(coupon)}
                  className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                >
                  <Edit size={16} />
                </button>
                <button 
                  onClick={() => handleDeleteCoupon(coupon._id)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg w-full max-w-md">
            <h2 className="text-xl font-bold mb-4">{editingCoupon ? 'Edit' : 'Create'} Discount Coupon</h2>
            
            <form onSubmit={handleCreateCoupon} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Select Product</label>
                <select
                  value={selectedProduct}
                  onChange={(e) => setSelectedProduct(e.target.value)}
                  className="w-full p-2 border rounded-lg"
                  required
                >
                  <option value="">Choose a product</option>
                  {products.map((product) => (
                    <option key={product._id} value={product._id}>
                      {product.name} - ₹{product.price}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Coupon Code</label>
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  className="w-full p-2 border rounded-lg"
                  placeholder="Enter coupon code"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Discount Type</label>
                <select
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value as "percentage" | "fixed")}
                  className="w-full p-2 border rounded-lg"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed Amount (₹)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Discount Value</label>
                <input
                  type="number"
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  className="w-full p-2 border rounded-lg"
                  placeholder={discountType === "percentage" ? "Enter percentage" : "Enter amount in ₹"}
                  min="0"
                  max={discountType === "percentage" ? "100" : undefined}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Start Date & Time</label>
                <input
                  type="datetime-local"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full p-2 border rounded-lg"
                  min={new Date().toISOString().slice(0, 16)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">End Date & Time</label>
                <input
                  type="datetime-local"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full p-2 border rounded-lg"
                  min={startDate || new Date().toISOString().slice(0, 16)}
                />
              </div>

              {selectedProduct && discountValue && (
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-sm text-gray-600">Preview:</p>
                  <p className="font-medium">
                    Original: ₹{products.find(p => p._id === selectedProduct)?.price || 0}
                  </p>
                  <p className="font-medium text-[#F6550C]">
                    Discount: {discountType === "percentage" ? `${discountValue}%` : `₹${discountValue}`}
                  </p>
                  <p className="font-bold text-green-600">
                    Final: ₹{(() => {
                      const product = products.find(p => p._id === selectedProduct);
                      if (!product) return 0;
                      const discount = parseFloat(discountValue) || 0;
                      if (discountType === "percentage") {
                        return (product.price - (product.price * discount) / 100).toFixed(2);
                      } else {
                        return (product.price - discount).toFixed(2);
                      }
                    })()}
                  </p>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-2 border rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 px-4 py-2 bg-[#F6550C] text-white rounded-lg hover:bg-orange-600 disabled:opacity-50"
                >
                  {loading ? (editingCoupon ? "Updating..." : "Creating...") : (editingCoupon ? "Update Coupon" : "Create Coupon")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}