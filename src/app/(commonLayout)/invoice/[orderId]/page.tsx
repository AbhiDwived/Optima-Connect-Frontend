"use client";

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Axios from 'axios';
import { useSelector } from 'react-redux';
import { RootState } from '@/app/lib/redux/store';
import Invoice from '../../components/ui/Invoice';
import Loading from "@/app/components/ui/Loading";
import {
  INVOICE_COMPANY,
  INVOICE_COMPANY_SELLER_ADDRESS,
} from '@/lib/constants/invoiceCompany';
import { formatDate } from '@/lib/utils/date';

interface OrderItem {
  _id: string;
  productId: string;
  quantity: number;
  price: number;
  productDetails: {
    _id: string;
    name: string;
    hsnCode?: string;
    gstRate?: number;
  };
  sellerDetails?: {
    brand?: {
      name?: string;
      phone?: string;
      gstin?: string;
      pan?: string;
      cin?: string;
      email?: string;
      address?: {
        companyName?: string;
        contactPerson?: string;
        streetAddress?: string;
        city?: string;
        state?: string;
        postalCode?: string;
      };
    };
  };
}

interface Order {
  _id: string | { $oid: string };
  id: string | { $oid: string };
  status: string;
  grandTotal: number;
  totalAmount?: number;
  totalPrice?: number;
  originalAmount?: number;
  discount?: number;
  taxAmount?: number;
  shippingCost?: number;
  deliveryCharges?: number;
  shiprocketCharges?: number;
  orderDate: string;
  invoiceNumber?: string;
  invoiceDate?: string;
  dispatchDate?: string;
  shippedAt?: string;
  paymentMethod: string;
  transactionId: string;
  items: OrderItem[];
  cgst?: number;
  sgst?: number;
  igst?: number;
  taxType?: "INTRASTATE" | "INTERSTATE";
  shippingDetails?: {
    fullName: string;
    address: string;
    city: string;
    district: string;
    state: string;
    phone: string;
    pincode?: string;
  };
  billingAddress?: any;
  shippingAddress?: any;
  customerDetails?: any;
}

const InvoicePage: React.FC = () => {
  const params = useParams();
  const orderId = params.orderId as string;
  const user = useSelector((state: RootState) => state.auth.user);
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchOrderDetails = async () => {
      try {
        let targetOrder = null;
        
        try {
          const invoiceResponse = await Axios.get(
            `${process.env.NEXT_PUBLIC_API_URL}/checkout/invoice/${orderId}`,
            { withCredentials: true }
          );
          targetOrder = invoiceResponse.data.data;
        } catch (invoiceError: any) {
          const errMsg = invoiceError?.response?.data?.message || "";
          if (errMsg.toLowerCase().includes("canceled") || errMsg.toLowerCase().includes("cancelled")) {
            setError("This order has been canceled. Tax invoice is not available for canceled orders.");
            return;
          }

          const userId = user?._id || user?.id;

          if (!userId) {
            setError("Authentication required");
            return;
          }

          const response = await Axios.get(
            `${process.env.NEXT_PUBLIC_API_URL}/checkout/order/${userId}`,
            {
              withCredentials: true,
            }
          );

          const orders = response.data.data;
          targetOrder = orders.find((o: Order) => {
            const orderIdStr = typeof o.id === 'object' && '$oid' in o.id ? o.id.$oid : o.id;
            const orderIdStr2 = typeof o._id === 'object' && '$oid' in o._id ? o._id.$oid : o._id;
            return orderIdStr === orderId || orderIdStr2 === orderId;
          });
        }

        if (!targetOrder) {
          setError("Order not found");
          return;
        }

        if (targetOrder.status?.toLowerCase() === 'canceled' || targetOrder.status?.toLowerCase() === 'cancelled') {
          setError("This order has been canceled. Tax invoice is not available for canceled orders.");
          return;
        }

        const itemsWithDetails = await Promise.all(
          targetOrder.items.map(async (item: OrderItem) => {
            try {
              const productResponse = await Axios.get(
                `${process.env.NEXT_PUBLIC_API_URL}/product/history/${item.productId}`
              );
              const productData = productResponse.data.data;
              
              let sellerData = null;
              if (productData.sellerEmail) {
                try {
                  const sellerResponse = await Axios.get(
                    `${process.env.NEXT_PUBLIC_API_URL}/seller/profile/${productData.sellerEmail}`
                  );
                  sellerData = sellerResponse.data.data;
                } catch (sellerErr) {
                  console.log('Seller fetch failed:', sellerErr);
                }
              }
              
              return {
                ...item,
                productDetails: {
                  ...productData,
                  gstRate: productData.gstRate !== undefined ? productData.gstRate : 18,
                  hsnCode: productData.hsnCode || 'N/A'
                },
                sellerDetails: sellerData
              };
            } catch (err) {
              return item;
            }
          })
        );

        setOrder({
          ...targetOrder,
          items: itemsWithDetails
        });
      } catch (err) {
        setError("Failed to fetch order details");
      } finally {
        setLoading(false);
      }
    };

    if (orderId) {
      fetchOrderDetails();
    }
  }, [orderId]);

  if (loading) return <Loading />;
  if (error) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
          <div className="w-14 h-14 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
            !
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Invoice Unavailable</h2>
          <p className="text-gray-600 mb-6 text-sm">{error}</p>
          <Link
            href="/order-history"
            className="inline-block px-5 py-2.5 bg-blue-600 text-white rounded-lg font-medium text-sm hover:bg-blue-700 transition"
          >
            Back to Orders
          </Link>
        </div>
      </div>
    );
  }
  if (!order) return <div className="text-center text-gray-500 text-lg">Order not found</div>;

  const orderHasSavedGST = (order as any).cgst !== undefined || (order as any).sgst !== undefined || (order as any).igst !== undefined;
  const orderTaxType = (order as any).taxType;

  const cgstAmount = (order as any).cgst || 0;
  const sgstAmount = (order as any).sgst || 0;
  const igstAmount = (order as any).igst || 0;

  // Prefer the stored taxType field; fall back to state comparison; last resort: amount-based
  const addressDataEarly = order.shippingDetails || order.shippingAddress || order.billingAddress || order.customerDetails || {};
  const buyerState0 = ((addressDataEarly as any).state || '').toLowerCase().trim();
  const sellerState0 = INVOICE_COMPANY.state.toLowerCase().trim();
  let isIntrastate = false;
  if (orderTaxType === 'INTRASTATE') {
    isIntrastate = true;
  } else if (orderTaxType === 'INTERSTATE') {
    isIntrastate = false;
  } else if (buyerState0 && sellerState0 && buyerState0 === sellerState0) {
    isIntrastate = true;
  } else {
    isIntrastate = cgstAmount > 0 && sgstAmount > 0;
  }
  
  const invoiceItems = order.items.map(item => {
    const gstRate = item.productDetails?.gstRate !== undefined ? item.productDetails.gstRate : 18;
    const grossAmount = item.price * item.quantity;
    const discount = 0; 
    const taxableValue = grossAmount - discount;
    
    let cgst = 0, sgst = 0, igst = 0;
    
    if (orderHasSavedGST && (cgstAmount > 0 || sgstAmount > 0 || igstAmount > 0)) {
      const totalOrderAmount = order.totalAmount || order.totalPrice || 0;
      const itemProportion = totalOrderAmount > 0 ? grossAmount / totalOrderAmount : 0;
      
      cgst = cgstAmount * itemProportion;
      sgst = sgstAmount * itemProportion;
      igst = igstAmount * itemProportion;
    } else {
      const orderTaxAmount = order.taxAmount || 0;
      if (orderTaxAmount > 0) {
        const totalOrderAmount = order.totalAmount || order.totalPrice || 0;
        const itemProportion = totalOrderAmount > 0 ? grossAmount / totalOrderAmount : 0;
        const itemTaxAmount = orderTaxAmount * itemProportion;
        
        if (isIntrastate) {
          cgst = itemTaxAmount / 2;
          sgst = itemTaxAmount / 2;
        } else {
          igst = itemTaxAmount;
        }
      } else {
        const taxAmount = (taxableValue * gstRate) / 100;
        if (isIntrastate) {
          cgst = taxAmount / 2;
          sgst = taxAmount / 2;
        } else {
          igst = taxAmount;
        }
      }
    }
    
    return {
      productId: item.productId,
      name: item.productDetails?.name || 'Product',
      hsnCode: item.productDetails?.hsnCode,
      quantity: item.quantity,
      grossAmount,
      discount,
      taxableValue,
      gstRate,
      cgst,
      sgst,
      igst,
      totalAmount: grossAmount + cgst + sgst + igst
    };
  });

  const totalQuantity = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const totalGrossAmount = invoiceItems.reduce((sum, item) => sum + item.grossAmount, 0);
  const totalDiscount = invoiceItems.reduce((sum, item) => sum + item.discount, 0);
  const totalTaxableValue = invoiceItems.reduce((sum, item) => sum + item.taxableValue, 0);
  
  const effectiveShippingCost = (order.shippingCost || order.deliveryCharges || order.shiprocketCharges || 0);

  let totalCgst, totalSgst, totalIgst;
  
  if (orderHasSavedGST && (cgstAmount > 0 || sgstAmount > 0 || igstAmount > 0)) {
    totalCgst = cgstAmount;
    totalSgst = sgstAmount;
    totalIgst = igstAmount;
  } else if (order.taxAmount && order.taxAmount > 0) {
    if (isIntrastate) {
      totalCgst = order.taxAmount / 2;
      totalSgst = order.taxAmount / 2;
      totalIgst = 0;
    } else {
      totalCgst = 0;
      totalSgst = 0;
      totalIgst = order.taxAmount;
    }
  } else {
    totalCgst = invoiceItems.reduce((sum, item) => sum + item.cgst, 0) + (effectiveShippingCost > 0 ? (isIntrastate ? effectiveShippingCost * 0.09 : 0) : 0);
    totalSgst = invoiceItems.reduce((sum, item) => sum + item.sgst, 0) + (effectiveShippingCost > 0 ? (isIntrastate ? effectiveShippingCost * 0.09 : 0) : 0);
    totalIgst = invoiceItems.reduce((sum, item) => sum + item.igst, 0) + (effectiveShippingCost > 0 ? (!isIntrastate ? effectiveShippingCost * 0.18 : 0) : 0);
  }

  const addressData = order.shippingDetails || order.shippingAddress || order.billingAddress || order.customerDetails || {};
  const customerName = addressData.fullName || addressData.name || 'Customer';
  const customerAddress = addressData.address || 'N/A';
  const customerCity = addressData.city || 'N/A';
  const customerState = addressData.state || 'N/A';
  const customerPhone = addressData.phone || addressData.phoneNumber || 'N/A';
  const customerPincode = addressData.pincode || addressData.zipCode || '000000';

  const finalIsIntrastate = isIntrastate;

  const orderIdStr = typeof order.id === 'object' && '$oid' in order.id ? order.id.$oid : (order.id || (typeof order._id === 'object' && '$oid' in order._id ? order._id.$oid : String(order._id || '')));

  const effectiveOrderDate = order.orderDate || (order as any).createdAt;
  const fy = (() => {
    const d = new Date(effectiveOrderDate);
    const y = d.getFullYear();
    const m = d.getMonth(); // 0-based; April = 3
    return m >= 3 ? `${y}-${String(y + 1).slice(-2)}` : `${y - 1}-${String(y).slice(-2)}`;
  })();
  const invoiceNumber = order.invoiceNumber || `OCPL/ONLINE/${orderIdStr.slice(-4)}/${fy}`;
  
  const invoiceData = {
    invoiceNumber,
    invoiceDate: formatDate(effectiveOrderDate),
    orderNumber: orderIdStr,
    orderDate: formatDate(effectiveOrderDate),
    
    parentCompanyName: "",
    companyName: INVOICE_COMPANY.legalName,
    companyAddress: INVOICE_COMPANY.billFromAddress,
    companyGstin: INVOICE_COMPANY.gstin,
    companyPan: INVOICE_COMPANY.pan,
    companyCin: INVOICE_COMPANY.cin,
    companyPhone: INVOICE_COMPANY.phone,
    
    billingAddress: {
      name: customerName,
      address: customerAddress,
      city: customerCity,
      state: customerState,
      pincode: customerPincode,
      phone: customerPhone,
      gstin: addressData.gstin || '',
      email: addressData.email || ''
    },
    shippingAddress: {
      name: customerName,
      address: customerAddress,
      city: customerCity,
      state: customerState,
      pincode: customerPincode,
      phone: customerPhone
    },
    
    placeOfSupply: customerState.toUpperCase(),
    isIntrastate: finalIsIntrastate,
    isReverseCharge: false,
    natureOfTransaction: finalIsIntrastate ? "INTRASTATE" : "INTERSTATE",
    natureOfSupply: "Goods",
    
    sellerAddress: INVOICE_COMPANY_SELLER_ADDRESS,
    
    items: invoiceItems,
    totalQuantity,
    totalGrossAmount,
    totalDiscount,
    totalTaxableValue,
    totalCgst,
    totalSgst,
    totalIgst,
    grandTotal: totalGrossAmount + effectiveShippingCost + totalCgst + totalSgst + totalIgst,
    platformFee: 0,
    shippingCost: effectiveShippingCost,
    
    originalAmount: order.originalAmount || totalGrossAmount,
    productDiscount: order.originalAmount ? Math.max(0, order.originalAmount - (order.totalAmount || order.totalPrice || 0)) : 0,
    currentTotal: order.totalAmount || order.totalPrice || 0
  };

  return (
    <div className="w-full min-h-screen bg-slate-200/80 py-6 sm:py-10 px-2 sm:px-4 flex justify-center">
      <div className="w-full max-w-[210mm] shadow-2xl bg-white rounded-sm overflow-hidden border border-gray-300">
        <Invoice {...invoiceData} />
      </div>
    </div>
  );
};

export default InvoicePage;