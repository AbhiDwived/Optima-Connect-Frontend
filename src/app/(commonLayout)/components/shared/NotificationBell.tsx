"use client";

import { useEffect, useState } from "react";
import { Bell, X, Check, TriangleAlert, Info } from "lucide-react";
import toast from "react-hot-toast";
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import { logoutUser } from "@/app/lib/redux/features/authSlice";
import { handleUserLogout } from "@/app/lib/utils/logoutApi";
import { formatDate as formatDateDMY } from "@/lib/utils/date";
import { hasAuthSession } from "@/app/lib/authSession";

interface Notification {
  _id: string;
  type: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
  metadata?: {
    oldPercentage?: number;
    newPercentage?: number;
    effectiveDate?: string;
    reason?: string;
    orderId?: string;
    productName?: string;
    quantity?: number;
    amount?: number;
    customerName?: string;
    paymentMethod?: string;
  };
}

interface NotificationBellProps {
  className?: string;
  onNotificationRead?: () => void;
}

const NotificationBell = ({ className = "", onNotificationRead }: NotificationBellProps) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const user = useSelector((state: RootState) => state.auth.user);
  const token = useSelector((state: RootState) => state.auth.token);
  const isInitialized = useSelector((state: RootState) => state.auth.isInitialized);
  const dispatch = useDispatch();

  const getAuthHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = {};
    const effectiveToken =
      (token && token !== 'cookie-session' ? token : null) ||
      (typeof window !== 'undefined'
        ? localStorage.getItem('accessToken') || localStorage.getItem('token')
        : null);

    if (effectiveToken && effectiveToken !== 'cookie-session') {
      headers['Authorization'] = `Bearer ${effectiveToken}`;
    }
    return headers;
  };

  const fetchNotifications = async () => {
    try {
      if (!user || !isInitialized || !hasAuthSession()) return;

      const { default: Axios } = await import("axios");
      const response = await Axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/notifications?limit=10`,
        {
          withCredentials: true,
          headers: getAuthHeaders(),
        }
      );

      if (response.data?.data) {
        const notifs = response.data.data.notifications || [];
        setNotifications(notifs);
        setUnreadCount(response.data.data.unreadCount || 0);
      }
    } catch (error: any) {
      if (error?.response?.status === 401) return;
      console.error("Failed to fetch notifications:", error);
    }
  };

  const fetchUnreadCount = async () => {
    try {
      if (typeof document !== "undefined" && document.hidden) return;
      if (!user || !isInitialized || !hasAuthSession()) return;

      const { default: Axios } = await import("axios");
      const response = await Axios.get(
        `${process.env.NEXT_PUBLIC_API_URL}/notifications/unread-count`,
        {
          withCredentials: true,
          headers: getAuthHeaders(),
        }
      );

      if (response.data?.data) {
        setUnreadCount(response.data.data.unreadCount || 0);
      }
    } catch (error: any) {
      if (error?.response?.status === 401) return;
      console.error("Failed to fetch unread count:", error);
    }
  };

  useEffect(() => {
    if (user && isInitialized && hasAuthSession()) {
      fetchUnreadCount();
      const interval = setInterval(() => {
        if (typeof document !== "undefined" && !document.hidden) {
          fetchUnreadCount();
        }
      }, 60000);
      return () => clearInterval(interval);
    }
  }, [user, isInitialized]);

  useEffect(() => {
    if (user && isInitialized && isOpen && hasAuthSession()) {
      fetchNotifications();
    }
  }, [user, isInitialized, isOpen]);

  const markAsRead = async (notificationId: string) => {
    try {
      if (!user) return;

      const { default: Axios } = await import("axios");
      await Axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/notifications/${notificationId}/read`,
        {},
        {
          withCredentials: true,
          headers: getAuthHeaders(),
        }
      );

      setNotifications(prev =>
        prev.map(notif =>
          notif._id === notificationId ? { ...notif, isRead: true } : notif
        )
      );
      setUnreadCount(prev => Math.max(0, prev - 1));

      if (onNotificationRead) {
        onNotificationRead();
      }

      const readNotification = notifications.find(n => n._id === notificationId);
      if (readNotification) {
        window.dispatchEvent(new CustomEvent('notificationRead', {
          detail: { notificationId, type: readNotification.type }
        }));
      }
    } catch (error: any) {
      if (error?.response?.status === 401) return;
      console.error("Failed to mark notification as read:", error);
    }
  };

  const markAllAsRead = async () => {
    try {
      if (!user) return;

      const { default: Axios } = await import("axios");
      await Axios.patch(
        `${process.env.NEXT_PUBLIC_API_URL}/notifications/mark-all-read`,
        {},
        {
          withCredentials: true,
          headers: getAuthHeaders(),
        }
      );

      setNotifications(prev =>
        prev.map(notif => ({ ...notif, isRead: true }))
      );
      setUnreadCount(0);
      toast.success("All notifications marked as read");

      if (onNotificationRead) {
        onNotificationRead();
      }

      window.dispatchEvent(new CustomEvent('allNotificationsRead'));
    } catch (error) {
      console.error("Failed to mark all notifications as read:", error);
      toast.error("Failed to mark all notifications as read");
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "commission_update":
        return <TriangleAlert className="w-4 h-4 text-orange-500" />;
      case "order_update":
        return <Info className="w-4 h-4 text-blue-500" />;
      case "withdrawal_update":
        return <Check className="w-4 h-4 text-green-500" />;
      default:
        return <Info className="w-4 h-4 text-gray-500" />;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));

    if (diffInHours < 1) return "Just now";
    if (diffInHours < 24) return `${diffInHours}h ago`;
    if (diffInHours < 48) return "Yesterday";
    return formatDateDMY(date);
  };

  if (!mounted || !user) return null;

  return (
    <div className={`relative ${className}`}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 min-w-[48px] min-h-[48px] flex items-center justify-center text-gray-600 hover:text-gray-900 transition-colors cursor-pointer"
        aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"}
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 bg-red-600 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-medium">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Notifications</h3>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                  >
                    Mark all read
                  </button>
                )}
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-gray-500 hover:text-gray-800 p-2 min-w-[36px] min-h-[36px] flex items-center justify-center cursor-pointer"
                  aria-label="Close notifications"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-4 text-center text-gray-500">
                <Bell className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                <p>No notifications yet</p>
              </div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification._id}
                  className={`p-4 border-b border-gray-100 hover:bg-gray-50 transition-colors ${!notification.isRead ? "bg-blue-50" : ""
                    }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-1">
                      {getNotificationIcon(notification.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-900 leading-relaxed">
                        {notification.message}
                      </p>
                      {notification.metadata && (
                        <div className="mt-2 text-xs text-gray-600">
                          {notification.metadata.oldPercentage !== undefined && (
                            <p>
                              Rate changed from {notification.metadata.oldPercentage}% to{" "}
                              {notification.metadata.newPercentage}%
                            </p>
                          )}
                          {notification.metadata.effectiveDate && (
                            <p>
                              Effective: {formatDateDMY(notification.metadata.effectiveDate)}
                            </p>
                          )}
                          {notification.metadata.orderId && (
                            <div className="mt-1 space-y-1">
                              <p><span className="font-medium">Order:</span> #{notification.metadata.orderId.slice(-6)}</p>
                              {notification.metadata.customerName && (
                                <p><span className="font-medium">Customer:</span> {notification.metadata.customerName}</p>
                              )}
                              {notification.metadata.paymentMethod && (
                                <p><span className="font-medium">Payment:</span> {notification.metadata.paymentMethod.toUpperCase()}</p>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-gray-500">
                          {formatDate(notification.createdAt)}
                        </span>
                        {!notification.isRead && (
                          <button
                            onClick={() => markAsRead(notification._id)}
                            className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                          >
                            Mark as read
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {notifications.length > 0 && (
            <div className="p-3 border-t border-gray-200 text-center">
              <a
                href={user?.role === 'seller' ? '/dashboard/seller/notifications' : '/dashboard/user/notifications'}
                className="text-sm text-blue-600 hover:text-blue-800 font-medium min-h-[44px] inline-flex items-center justify-center"
                onClick={() => setIsOpen(false)}
              >
                View all notifications
              </a>
            </div>
          )}
        </div>
      )}

      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
};

export default NotificationBell;
