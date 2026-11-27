"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useEffect, useState, Suspense } from "react";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import Link from "next/link";
import { CheckCircle, XCircle, ArrowRight, RefreshCw, Home } from "lucide-react";
import { trackPurchase } from "@/app/lib/tracker";

function PaymentCallbackContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const authUser = useSelector((state: RootState) => state.auth.user);
    const status = searchParams.get("status");
    const orderIdParam = searchParams.get("order_id") || searchParams.get("orderId");
    const orderId = orderIdParam ? orderIdParam.split(',')[0] : null;
    const paymentId = searchParams.get("payment_id");
    const rawMessage = searchParams.get("message");
    const message = rawMessage ? decodeURIComponent(rawMessage) : null;

    const [countdown, setCountdown] = useState(6);
    const [orderDetails, setOrderDetails] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    const isSuccess = status === "success" || status === "CHARGED";

    const [recovered, setRecovered] = useState(false);

    useEffect(() => {
        const fetchOrderDetails = async () => {
            if (!orderId) {
                setLoading(false);
                return;
            }

            try {
                const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/payment/check-order/${orderId}`, {
                    credentials: "include",
                });
                if (response.ok) {
                    const data = await response.json();
                    if (data.success && data.data) {
                        const ord = data.data.order;
                        setOrderDetails(ord);
                        if (ord) {
                            trackPurchase({
                                orderId: ord._id || ord.id || orderId || "order",
                                orderNumber: ord.orderNumber || ord._id,
                                grandTotal: ord.grandTotal || ord.totalAmount || 0,
                                paymentMethod: ord.paymentMethod || "online",
                                itemCount: ord.items?.length || 1,
                            });
                        }
                        localStorage.removeItem("pendingCheckoutPayloads");
                        localStorage.removeItem("pendingOrderIds");
                        localStorage.removeItem("cart");
                        localStorage.removeItem("appliedCoupons");
                        localStorage.removeItem("totalDiscount");
                        window.dispatchEvent(new Event("cartUpdated"));
                    }
                } else {
                    if (!recovered && response.status === 404 && isSuccess) {
                        console.log("Order not found, attempting recovery from local storage...");
                        await processSuccessfulOrder();
                    }
                }
            } catch (e) {
                console.error("Failed to fetch order", e);
            } finally {
                if (recovered) return;
                setLoading(false);
            }
        };

        const processSuccessfulOrder = async () => {
            try {
                const storedPayloads = localStorage.getItem("pendingCheckoutPayloads");
                let createdOrderData: any = null;

                if (storedPayloads) {
                    const payloads = JSON.parse(storedPayloads);
                    for (const basePayload of payloads) {
                        const orderData = {
                            ...basePayload,
                            status: "Confirmed",
                            adminPaymentStatus: "received",
                            transactionId: paymentId || orderId,
                            gatewayOrderId: orderId,
                            paymentDetails: {
                                orderId: orderId,
                                paymentId: paymentId || orderId,
                                status: "CHARGED"
                            }
                        };

                        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/checkout`, {
                            method: 'POST',
                            credentials: 'include',
                            headers: {
                                'Content-Type': 'application/json',
                            },
                            body: JSON.stringify(orderData)
                        });

                        if (response.ok) {
                            const resJson = await response.json();
                            createdOrderData = resJson.data || resJson;
                        }
                    }

                    if (createdOrderData) {
                        setOrderDetails(createdOrderData);
                        setRecovered(true);
                        localStorage.removeItem("pendingCheckoutPayloads");
                        localStorage.removeItem("pendingOrderIds");
                        localStorage.removeItem("cart");
                        localStorage.removeItem("appliedCoupons");
                        localStorage.removeItem("totalDiscount");
                        window.dispatchEvent(new Event("cartUpdated"));
                    }
                } else {
                    // Fallback to cart recovery
                    await attemptRecovery();
                }
            } catch (err) {
                console.error("Failed to process successful order:", err);
            } finally {
                setLoading(false);
            }
        };

        const attemptRecovery = async () => {
            try {
                const storedCart = localStorage.getItem("cart");

                if (!storedCart || !authUser) {
                    setLoading(false);
                    return;
                }

                const cartItems = JSON.parse(storedCart);
                const user = authUser;

                if (cartItems.length === 0) {
                    setLoading(false);
                    return;
                }

                const totalAmount = cartItems.reduce((acc: number, item: any) => acc + (item.price * item.quantity), 0);

                const orderData = {
                    userId: user._id || (user as any).id,
                    items: cartItems.map((item: any) => ({
                        productId: item.productId,
                        quantity: item.quantity,
                        price: item.price,
                        sellerEmail: item.sellerEmail || "info@optimaconnect.in",
                        sellerName: item.sellerName || "Optima Connect",
                        name: item.name,
                        productImage: item.productImages || [],
                        color: Array.isArray(item.color) ? item.color[0] : item.color,
                        size: Array.isArray(item.size) ? item.size[0] : item.size,
                    })),
                    totalAmount: totalAmount,
                    grandTotal: totalAmount,
                    shippingCost: 0,
                    status: "Confirmed",
                    adminPaymentStatus: "received",
                    paymentMethod: "hdfc",
                    paymentDetails: {
                        orderId: orderId,
                        paymentId: paymentId || orderId,
                        status: "CHARGED"
                    },
                    gatewayOrderId: orderId,
                    transactionId: paymentId || orderId,
                    orderDate: new Date().toISOString(),
                    shippingDetails: {
                        fullName: user.name,
                        phone: user.phone,
                        email: user.email,
                        address: user.address || "Address not provided",
                        city: user.city || "Mumbai",
                        district: user.district || user.city || "Not specified",
                        state: user.state || "Maharashtra",
                        country: "India",
                        pincode: "400001",
                        deliveryNote: "Created via automated recovery"
                    },
                    deliveryNote: "Auto-recovered order",
                    gstRate: 18
                };

                const createResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/checkout`, {
                    method: 'POST',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(orderData)
                });

                if (createResponse.ok) {
                    const createdOrder = await createResponse.json();
                    setOrderDetails(createdOrder.data);
                    setRecovered(true);
                    localStorage.removeItem("pendingCheckoutPayloads");
                    localStorage.removeItem("pendingOrderIds");
                    localStorage.removeItem("cart");
                    localStorage.removeItem("appliedCoupons");
                    localStorage.removeItem("totalDiscount");
                    window.dispatchEvent(new Event("cartUpdated"));
                }
            } catch (e) {
                console.error("Recovery failed", e);
            } finally {
                setLoading(false);
            }
        };

        fetchOrderDetails();
    }, [orderId, recovered, isSuccess, authUser, paymentId]);

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
        }).format(amount);
    };
    useEffect(() => {
        const timer = setInterval(() => {
            setCountdown((prev) => {
                if (prev <= 1) {
                    clearInterval(timer);
                    router.push("/order-history");
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [router]);

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-purple-50 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-xl border border-gray-100 relative overflow-hidden">
                <div className={`absolute top-0 left-0 w-full h-2 ${isSuccess ? "bg-gradient-to-r from-green-400 to-emerald-500" : "bg-gradient-to-r from-red-400 to-rose-500"}`}></div>

                <div className="text-center">
                    <div className="relative inline-block">
                        {isSuccess ? (
                            <div className="mx-auto flex items-center justify-center h-20 w-20 rounded-full bg-green-50 mb-4 animate-[bounce_1s_infinite]">
                                <CheckCircle className="h-10 w-10 text-green-500" strokeWidth={3} />
                            </div>
                        ) : (
                            <div className="mx-auto flex items-center justify-center h-20 w-20 rounded-full bg-red-50 mb-4">
                                <XCircle className="h-10 w-10 text-red-500" strokeWidth={3} />
                            </div>
                        )}
                    </div>

                    <h2 className={`text-2xl font-bold bg-clip-text text-transparent ${isSuccess ? 'bg-gradient-to-r from-green-600 to-emerald-600' : 'bg-gradient-to-r from-red-600 to-rose-600'}`}>
                        {isSuccess ? "Payment Successful!" : "Payment Failed"}
                    </h2>

                    <p className="mt-2 text-sm text-gray-500">
                        {isSuccess
                            ? "Your transaction has been completed."
                            : message || "Something went wrong with your transaction."}
                    </p>
                </div>

                <div className="mt-6 bg-gray-50/80 rounded-xl p-4 border border-gray-100">
                    {loading ? (
                        <div className="space-y-3 animate-pulse">
                            <div className="h-4 bg-gray-200 rounded w-full"></div>
                            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-gray-500">Status</span>
                                <span className={`font-semibold px-2 py-0.5 rounded-full text-xs ${isSuccess ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                    {isSuccess ? 'Completed' : 'Failed'}
                                </span>
                            </div>

                            {!isSuccess && message && (
                                <div className="flex justify-between items-start text-sm">
                                    <span className="text-gray-500">Reason</span>
                                    <span className="font-medium text-red-600 text-right max-w-[200px] break-words">{message}</span>
                                </div>
                            )}

                            {orderDetails?.grandTotal && (
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-gray-500">Amount Paid</span>
                                    <span className="font-semibold text-gray-900">{formatCurrency(orderDetails.grandTotal)}</span>
                                </div>
                            )}

                            {orderDetails?.shippingDetails?.fullName && (
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-gray-500">Customer</span>
                                    <span className="font-medium text-gray-700">{orderDetails.shippingDetails.fullName}</span>
                                </div>
                            )}

                            {orderId && (
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-gray-500">Order ID</span>
                                    <span className="font-mono font-medium text-gray-700 truncate max-w-[150px]" title={orderId}>{orderId.split(',')[0]}</span>
                                </div>
                            )}

                            {paymentId && (
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-gray-500">Transaction ID</span>
                                    <span className="font-mono font-medium text-gray-700 truncate max-w-[150px]" title={paymentId}>{paymentId}</span>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="mt-6 space-y-4">
                    <div className="text-center text-xs text-gray-400">
                        Redirecting to order history in {countdown}s...
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <Link
                            href="/"
                            className="flex items-center justify-center px-4 py-2.5 border border-gray-200 text-sm font-medium rounded-xl text-gray-600 bg-white hover:bg-gray-50 hover:border-gray-300 transition-all focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-gray-200"
                        >
                            <Home className="mr-2 h-4 w-4" />
                            Home
                        </Link>

                        <Link
                            href="/order-history"
                            className={`flex items-center justify-center px-4 py-2.5 border border-transparent text-sm font-medium rounded-xl text-white shadow-lg transition-all transform hover:-translate-y-0.5 ${isSuccess
                                ? "bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 shadow-green-200"
                                : "bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 shadow-red-200"
                                }`}
                        >
                            Orders <ArrowRight className="ml-2 h-4 w-4" />
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function PaymentCallbackPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="animate-pulse flex flex-col items-center">
                    <div className="h-12 w-12 bg-gray-200 rounded-full mb-4"></div>
                    <div className="h-4 w-48 bg-gray-200 rounded mb-2"></div>
                    <div className="h-4 w-32 bg-gray-200 rounded"></div>
                </div>
            </div>
        }>
            <PaymentCallbackContent />
        </Suspense>
    );
}
