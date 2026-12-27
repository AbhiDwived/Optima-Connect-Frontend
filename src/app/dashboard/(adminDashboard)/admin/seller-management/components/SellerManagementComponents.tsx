import React from "react";
import Image from "next/image";
import { Package, DollarSign, ShoppingCart, AlertCircle, Store, Mail, Phone, Clock } from "lucide-react";
import { formatDate } from "@/lib/utils/date";

export type Vendor = {
  userEmail: string;
  brand: { name: string; slug: string; logo?: string; phone?: string; location?: string; description?: string };
  validTill: string;
  totalProducts: number;
  totalSales: number;
  totalOrders: number;
  lowStockProducts: number;
  recentProducts: any[];
  salesData: any[];
};

interface SellerProfileCardProps {
  vendor: Vendor;
  onViewStore: () => void;
  onSyncVerification: () => void;
}

export function SellerProfileCard({ vendor, onViewStore, onSyncVerification }: SellerProfileCardProps) {
  return (
    <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6 border border-gray-100 mb-6 sm:mb-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="lg:col-span-2">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-3 sm:mb-4">{vendor.brand.name}</h2>
          <div className="space-y-2">
            <div className="flex items-center text-gray-600">
              <Mail className="w-4 h-4 mr-2 text-gray-400" />
              <span>{vendor.userEmail}</span>
            </div>
            {vendor.brand.phone && (
              <div className="flex items-center text-gray-600">
                <Phone className="w-4 h-4 mr-2 text-gray-400" />
                <span>{vendor.brand.phone}</span>
              </div>
            )}
            <div className="flex items-center text-gray-600">
              <Clock className="w-4 h-4 mr-2 text-gray-400" />
              <span>Valid till: {formatDate(vendor.validTill)}</span>
            </div>
          </div>
        </div>
        <div className="space-y-2">
          <button 
            onClick={onViewStore}
            className="w-full flex items-center justify-center px-4 py-3 bg-[#F6550C] text-white rounded-lg hover:bg-orange-600 transition-colors"
          >
            <Store className="w-4 h-4 mr-2" />
            View Store
          </button>
          <button 
            onClick={onSyncVerification}
            className="w-full flex items-center justify-center px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
          >
            ✓ Sync Verification
          </button>
        </div>
      </div>
    </div>
  );
}

interface SellerStatsCardsProps {
  totalProducts: number;
  totalSales: number;
  totalOrders: number;
  lowStockProducts: number;
}

export function SellerStatsCards({ totalProducts, totalSales, totalOrders, lowStockProducts }: SellerStatsCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <div className="flex items-center">
          <div className="p-3 bg-blue-100 rounded-lg">
            <Package className="w-6 h-6 text-blue-600" />
          </div>
          <div className="ml-4">
            <p className="text-sm font-medium text-gray-600">Total Products</p>
            <p className="text-2xl font-bold text-gray-900">{totalProducts}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <div className="flex items-center">
          <div className="p-3 bg-green-100 rounded-lg">
            <DollarSign className="w-6 h-6 text-green-600" />
          </div>
          <div className="ml-4">
            <p className="text-sm font-medium text-gray-600">Total Sales</p>
            <p className="text-2xl font-bold text-gray-900">₹{totalSales.toLocaleString()}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <div className="flex items-center">
          <div className="p-3 bg-purple-100 rounded-lg">
            <ShoppingCart className="w-6 h-6 text-purple-600" />
          </div>
          <div className="ml-4">
            <p className="text-sm font-medium text-gray-600">Total Orders</p>
            <p className="text-2xl font-bold text-gray-900">{totalOrders}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <div className="flex items-center">
          <div className="p-3 bg-red-100 rounded-lg">
            <AlertCircle className="w-6 h-6 text-red-600" />
          </div>
          <div className="ml-4">
            <p className="text-sm font-medium text-gray-600">Low Stock</p>
            <p className="text-2xl font-bold text-gray-900">{lowStockProducts}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

interface SellerProductsListProps {
  products: any[];
  totalProducts: number;
  brandSlug: string;
  onViewStore: () => void;
}

export function SellerProductsList({ products, totalProducts, brandSlug, onViewStore }: SellerProductsListProps) {
  return (
    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">All Products ({totalProducts})</h3>
        <button 
          onClick={onViewStore}
          className="text-[#F6550C] hover:text-orange-600 text-sm font-medium"
        >
          View Store
        </button>
      </div>
      <div className="space-y-3">
        {products.length > 0 ? (
          products.map((product: any, idx: number) => (
            <div key={idx} className="flex items-center justify-between p-2 sm:p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center space-x-2 sm:space-x-3 flex-1 min-w-0">
                {product.productImages?.[0] ? (
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg overflow-hidden relative flex-shrink-0 bg-white border border-gray-200">
                    <Image 
                      src={product.productImages[0]} 
                      alt={product.name || "Product"}
                      fill
                      className="object-cover"
                      sizes="40px"
                    />
                  </div>
                ) : (
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-gray-200 flex items-center justify-center flex-shrink-0">
                    <Package className="w-4 h-4 text-gray-400" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-gray-900 text-xs sm:text-sm truncate">{product.name}</p>
                  <p className="text-xs text-gray-500 truncate">{product.category}</p>
                </div>
              </div>
              <div className="text-right flex-shrink-0 ml-2">
                <p className="font-bold text-gray-900 text-sm">₹{product.price}</p>
                <p className="text-xs text-gray-500">Stock: {product.stockQuantity || 0}</p>
              </div>
            </div>
          ))
        ) : (
          <p className="text-gray-500 text-center py-4">No products found</p>
        )}
      </div>
    </div>
  );
}

interface SellerRecentOrdersListProps {
  orders: any[];
}

export function SellerRecentOrdersList({ orders }: SellerRecentOrdersListProps) {
  return (
    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Orders</h3>
      <div className="space-y-3">
        {orders.length > 0 ? (
          orders.map((order: any, idx: number) => (
            <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <p className="font-medium text-gray-900 text-sm">#{order.id?.slice(-6) || 'N/A'}</p>
                <p className="text-xs text-gray-500">{formatDate(order.createdAt)}</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-gray-900">₹{order.totalPrice}</p>
                <span className={`text-xs px-2 py-1 rounded-full ${
                  order.status === 'Delivered' ? 'bg-green-100 text-green-800' :
                  order.status === 'Shipped' ? 'bg-blue-100 text-blue-800' :
                  order.status === 'Processing' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {order.status || 'Pending'}
                </span>
              </div>
            </div>
          ))
        ) : (
          <p className="text-gray-500 text-center py-4">No orders found</p>
        )}
      </div>
    </div>
  );
}
