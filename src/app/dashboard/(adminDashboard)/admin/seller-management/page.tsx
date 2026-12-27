"use client";
import WithAuth from "@/lib/utils/withAuth";
import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "@/app/lib/toast";
import { ArrowLeft } from "lucide-react";
import {
  Vendor,
  SellerProfileCard,
  SellerStatsCards,
  SellerProductsList,
  SellerRecentOrdersList,
} from "./components/SellerManagementComponents";

function VendorManagementPage() {
  const token = useSelector((state: any) => state.auth.token);
  const router = useRouter();
  const searchParams = useSearchParams();
  const sellerEmail = searchParams.get('seller');
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [loading, setLoading] = useState(false);

  const getAuthHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = {};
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

  useEffect(() => {
    if (sellerEmail) {
      fetchVendorDetails();
    }
  }, [sellerEmail, token]);

  const fetchVendorDetails = async () => {
    setLoading(true);
    try {
      const [sellerData, productsData, ordersData] = await Promise.all([
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/seller/profile/${sellerEmail}`, {
          credentials: 'include',
          headers: getAuthHeaders(),
        }).then((r) => r.json()),
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/product`, { credentials: 'include', headers: getAuthHeaders() }).then((r) => r.json()),
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/checkout`, {
          credentials: 'include',
          headers: getAuthHeaders(),
        }).then((r) => r.json()),
      ]);

      const sellerProducts = productsData.data.filter((p: any) => p.sellerEmail === sellerEmail);
      const sellerOrders = ordersData.data.filter((order: any) => 
        order.items.some((item: any) => item.sellerEmail === sellerEmail)
      );

      const totalSales = sellerOrders.reduce((sum: number, order: any) => {
        const sellerItems = order.items.filter((item: any) => item.sellerEmail === sellerEmail);
        return sum + sellerItems.reduce((itemSum: number, item: any) => itemSum + (item.price * item.quantity), 0);
      }, 0);

      const lowStockProducts = sellerProducts.filter((p: any) => {
        const totalStock = p.variants?.reduce((sum: number, v: any) => sum + (v.stock || 0), 0) || p.stockQuantity || 0;
        return totalStock <= 5;
      }).length;

      const vendorData = {
        userEmail: sellerEmail!,
        brand: sellerData.data?.brand || { name: "Unknown Brand", slug: "unknown" },
        validTill: sellerData.data?.validTill?.$date || sellerData.data?.validTill || new Date().toISOString(),
        totalProducts: sellerProducts.length,
        totalSales,
        totalOrders: sellerOrders.length,
        lowStockProducts,
        recentProducts: sellerProducts,
        salesData: sellerOrders.slice(0, 10)
      };

      setVendor(vendorData);
    } catch (err: any) {
      toast.error("Error fetching vendor details");
    } finally {
      setLoading(false);
    }
  };

  const handleSyncVerification = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/seller/sync-verification`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        toast.success('Verification status synced successfully!');
        fetchVendorDetails();
      }
    } catch (error) {
      toast.error('Failed to sync verification');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-[#F6550C]"></div>
      </div>
    );
  }

  if (!sellerEmail) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">No Vendor Selected</h2>
          <button 
            onClick={() => router.push('/dashboard/admin/sellers')}
            className="bg-[#F6550C] text-white px-6 py-3 rounded-lg hover:bg-orange-600 transition-colors"
          >
            Go to Sellers
          </button>
        </div>
      </div>
    );
  }

  if (!vendor) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Vendor Not Found</h2>
          <button 
            onClick={() => router.push('/dashboard/admin/sellers')}
            className="bg-[#F6550C] text-white px-6 py-3 rounded-lg hover:bg-orange-600 transition-colors"
          >
            Back to Sellers
          </button>
        </div>
      </div>
    );
  }

  const expired = new Date(vendor.validTill).getTime() < Date.now();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
            <button 
              onClick={() => router.push('/dashboard/admin/sellers')}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex-1">
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900">{vendor.brand.name} - Vendor Management</h1>
            </div>
            <div className={`px-3 py-1 sm:px-4 sm:py-2 rounded-full text-xs sm:text-sm font-medium ${
              expired ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800"
            }`}>
              {expired ? "Expired" : "Active"}
            </div>
          </div>
        </div>
      </div>

      <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
        <SellerProfileCard 
          vendor={vendor}
          onViewStore={() => router.push(`/stores/${vendor.brand.slug}`)}
          onSyncVerification={handleSyncVerification}
        />

        <SellerStatsCards 
          totalProducts={vendor.totalProducts}
          totalSales={vendor.totalSales}
          totalOrders={vendor.totalOrders}
          lowStockProducts={vendor.lowStockProducts}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-8">
          <SellerProductsList 
            products={vendor.recentProducts}
            totalProducts={vendor.totalProducts}
            brandSlug={vendor.brand.slug}
            onViewStore={() => router.push(`/stores/${vendor.brand.slug}`)}
          />

          <SellerRecentOrdersList 
            orders={vendor.salesData}
          />
        </div>
      </div>
    </div>
  );
}

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["admin"]}>
      <React.Suspense fallback={<div className="p-8 text-center text-gray-500">Loading...</div>}>
        <VendorManagementPage />
      </React.Suspense>
    </WithAuth>
  );
}