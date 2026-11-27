"use client";

import { useSelector, useDispatch } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import { updateUser, logoutUser } from "@/app/lib/redux/features/authSlice";
import { useRouter, useSearchParams } from "next/navigation";
import { User, Edit, CreditCard, Gift, Heart, Bell, Star, Package, Menu, X, Save, Building, MessageSquare } from "lucide-react";
import { formatPrice } from "@/lib/utils/productUtils";
import { formatDate } from "@/lib/utils/date";
import { slugify } from "@/lib/utils/slug";
import Link from "next/link";
import { useState, useEffect, Suspense } from "react";
import toast from "react-hot-toast";
import axios from "axios";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";
import UserSidebar from "@/app/(commonLayout)/components/shared/UserSidebar";
import Loading from "@/app/components/ui/Loading";

const ProfilePageContent = () => {
  const user = useSelector((state: RootState) => state.auth.user);
  const isInitialized = useSelector((state: RootState) => state.auth.isInitialized);
  const dispatch = useDispatch();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [selectedSection, setSelectedSection] = useState(searchParams.get('tab') || "profile");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [loading, setLoading] = useState({ inquiries: false, data: false });
  const [savedCards, setSavedCards] = useState<any[]>([]);
  const [coupons, setCoupons] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [wishlist, setWishlist] = useState<any[]>([]);

  const [formData, setFormData] = useState({
    name: user?.name || '',
    gender: user?.gender || '',
    address: user?.address || '',
    gstin: user?.gstin || '',
    pan: user?.pan || '',
    cin: user?.cin || '',
    companyName: user?.companyName || '',
    legalName: user?.legalName || '',
    billingAddress: {
      name: user?.billingAddress?.name || '',
      address: user?.billingAddress?.address || '',
      city: user?.billingAddress?.city || '',
      state: user?.billingAddress?.state || '',
      pincode: user?.billingAddress?.pincode || '',
      phone: user?.billingAddress?.phone || ''
    }
  });

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        gender: user.gender || '',
        address: user.address || '',
        gstin: user.gstin || '',
        pan: user.pan || '',
        cin: user.cin || '',
        companyName: user.companyName || '',
        legalName: user.legalName || '',
        billingAddress: {
          name: user.billingAddress?.name || '',
          address: user.billingAddress?.address || '',
          city: user.billingAddress?.city || '',
          state: user.billingAddress?.state || '',
          pincode: user.billingAddress?.pincode || '',
          phone: user.billingAddress?.phone || ''
        }
      });
    }
  }, [user]);

  const markNotificationAsRead = async (notificationId: string) => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      if (!apiUrl) return;

      await axios.patch(`${apiUrl}/notifications/${notificationId}/read`, {}, {
        withCredentials: true,
      });

      setNotifications(prev =>
        prev.map((notif: any) =>
          (notif._id === notificationId || notif.id === notificationId)
            ? { ...notif, isRead: true, read: true }
            : notif
        )
      );
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  const markAllNotificationsAsRead = async () => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      if (!apiUrl) return;

      await axios.patch(`${apiUrl}/notifications/mark-all-read`, {}, {
        withCredentials: true,
      });

      setNotifications(prev =>
        prev.map((notif: any) => ({ ...notif, isRead: true, read: true }))
      );
      toast.success('All notifications marked as read');
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error);
      toast.error('Failed to mark all notifications as read');
    }
  };

  const handleInputChange = (field: string, value: string) => {
    if (field.startsWith('billingAddress.')) {
      const subField = field.split('.')[1];
      setFormData(prev => ({
        ...prev,
        billingAddress: {
          ...prev.billingAddress,
          [subField]: value
        }
      }));
    } else {
      setFormData(prev => ({ ...prev, [field]: value }));
    }
  };

  const handleSave = async () => {
    setIsLoading(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      if (!apiUrl || !apiUrl.startsWith('http')) {
        throw new Error('Invalid API URL configuration');
      }

      const response = await axios.patch(`${apiUrl}/users/me`, formData, {
        withCredentials: true,
      });

      if (response.data?.success || response.status === 200) {
        const updatedUserData = response.data.data;
        dispatch(updateUser(updatedUserData));
        setIsEditing(false);
        toast.success('Profile updated successfully!');
      } else {
        throw new Error(response.data?.message || 'Update failed');
      }
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Failed to update profile. Please try again.';
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const [phoneChangeStep, setPhoneChangeStep] = useState<'idle' | 'enter-phone' | 'enter-otp'>('idle');
  const [newPhoneInput, setNewPhoneInput] = useState('');
  const [phoneOtpInput, setPhoneOtpInput] = useState('');
  const [phoneChangeLoading, setPhoneChangeLoading] = useState(false);

  const handleStartPhoneChange = () => {
    setNewPhoneInput('');
    setPhoneOtpInput('');
    setPhoneChangeStep('enter-phone');
  };

  const handleCancelPhoneChange = () => {
    setPhoneChangeStep('idle');
    setNewPhoneInput('');
    setPhoneOtpInput('');
  };

  const handleSendPhoneOtp = async () => {
    if (!newPhoneInput.trim()) {
      toast.error('Please enter a phone number.');
      return;
    }
    setPhoneChangeLoading(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      const response = await axios.post(
        `${apiUrl}/users/me/phone/request-change`,
        { newPhone: newPhoneInput },
        { withCredentials: true }
      );
      const result = response.data;
      if (response.data?.success) {
        if (result.data?.smsDelivered === false) {
          toast('We could not confirm the OTP SMS was delivered. You can still enter the code if you received it, or try again.', { icon: '⚠️' });
        } else {
          toast.success('OTP sent to your mobile number.');
        }
        setPhoneChangeStep('enter-otp');
      } else {
        toast.error(result.message || 'Failed to send OTP to the new number.');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to send OTP. Please try again.');
    } finally {
      setPhoneChangeLoading(false);
    }
  };

  const handleConfirmPhoneOtp = async () => {
    if (phoneOtpInput.trim().length !== 6) {
      toast.error('Please enter the 6-digit OTP.');
      return;
    }
    setPhoneChangeLoading(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      const response = await axios.post(
        `${apiUrl}/users/me/phone/confirm-change`,
        { otp: phoneOtpInput },
        { withCredentials: true }
      );
      if (response.data?.success) {
        dispatch(updateUser({ ...user!, phone: newPhoneInput, isPhoneVerified: true }));
        handleCancelPhoneChange();
        toast.success('Phone number updated successfully.');
      } else {
        toast.error(response.data?.message || 'Invalid OTP. Please try again.');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to confirm OTP. Please try again.');
    } finally {
      setPhoneChangeLoading(false);
    }
  };

  const fetchInquiries = async (signal?: AbortSignal) => {
    if (!user?.email) return;
    setLoading(prev => ({ ...prev, inquiries: true }));
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || '/api';
      const response = await axios.get(`${apiUrl}/inquiry/user/${encodeURIComponent(user.email)}`, {
        signal,
        withCredentials: true,
      });

      if (response.data?.success) {
        setInquiries(response.data.data || []);
      } else {
        setInquiries([]);
      }
    } catch (error: any) {
      if (!axios.isCancel(error)) {
        setInquiries([]);
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(prev => ({ ...prev, inquiries: false }));
      }
    }
  };

  const fetchSavedCards = async (signal?: AbortSignal) => {
    setLoading(prev => ({ ...prev, data: true }));
    try {
      setSavedCards([]);
    } catch (error) {
      if (error instanceof Error && error.name !== 'AbortError') {
        setSavedCards([]);
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(prev => ({ ...prev, data: false }));
      }
    }
  };

  const fetchCoupons = async (signal?: AbortSignal) => {
    setLoading(prev => ({ ...prev, data: true }));
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      if (!apiUrl || !apiUrl.startsWith('http')) {
        throw new Error('Invalid API URL configuration');
      }

      const response = await axios.get(`${apiUrl}/coupon/active`, {
        signal,
        withCredentials: true,
      });
      if (response.data?.success) {
        setCoupons(response.data.data || []);
      } else {
        setCoupons([]);
      }
    } catch (error: any) {
      if (!axios.isCancel(error)) {
        setCoupons([]);
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(prev => ({ ...prev, data: false }));
      }
    }
  };

  const fetchReviews = async (signal?: AbortSignal) => {
    setLoading(prev => ({ ...prev, data: true }));
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      if (!apiUrl || !apiUrl.startsWith('http')) {
        throw new Error('Invalid API URL configuration');
      }

      const response = await axios.get(`${apiUrl}/reviews/all?limit=50`, {
        signal,
        withCredentials: true,
      });
      if (response.data?.success) {
        const userReviews = (response.data.data || []).filter(
          (review: any) => review.userId === user?._id || review.userId === user?.id
        );
        setReviews(userReviews || []);
      } else {
        setReviews([]);
      }
    } catch (error: any) {
      if (!axios.isCancel(error)) {
        setReviews([]);
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(prev => ({ ...prev, data: false }));
      }
    }
  };

  const fetchNotifications = async (signal?: AbortSignal) => {
    setLoading(prev => ({ ...prev, data: true }));
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      if (!apiUrl || !apiUrl.startsWith('http')) {
        throw new Error('Invalid API URL configuration');
      }

      const response = await axios.get(`${apiUrl}/notifications`, {
        withCredentials: true,
        signal,
      });
      if (response.data?.success) {
        const notifs = Array.isArray(response.data.data?.notifications)
          ? response.data.data.notifications
          : Array.isArray(response.data.data)
          ? response.data.data
          : [];
        setNotifications(notifs);
      } else {
        setNotifications([]);
      }
    } catch (error: any) {
      if (!axios.isCancel(error)) {
        console.error('Failed to fetch notifications:', error);
        setNotifications([]);
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(prev => ({ ...prev, data: false }));
      }
    }
  };

  const fetchWishlist = async (signal?: AbortSignal) => {
    setLoading(prev => ({ ...prev, data: true }));
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      if (!apiUrl || !apiUrl.startsWith('http')) {
        setWishlist([]);
        return;
      }

      const response = await axios.get(`${apiUrl}/wishlist`, {
        withCredentials: true,
        signal,
      });
      if (response.data?.success) {
        setWishlist(response.data.data || []);
      } else {
        setWishlist([]);
      }
    } catch (error: any) {
      if (!axios.isCancel(error)) {
        setWishlist([]);
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(prev => ({ ...prev, data: false }));
      }
    }
  };

  const handleRemoveFromWishlist = async (productId: string) => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl) return;

    const previousWishlist = wishlist;
    setWishlist((prev) => prev.filter((item) => item.id !== productId));

    try {
      const response = await axios.post(
        `${apiUrl}/wishlist/remove`,
        { productId },
        { withCredentials: true }
      );
      if (!response.data?.success) {
        throw new Error(response.data?.message || 'Failed to remove item');
      }
      toast.success('Removed from wishlist');
    } catch (error: any) {
      setWishlist(previousWishlist);
      toast.error(error.response?.data?.message || 'Could not remove item. Please try again.');
    }
  };

  const handleAddToCartFromWishlist = (item: any) => {
    if (!item.inStock) return;
    let cart: any[] = [];
    try { cart = JSON.parse(localStorage.getItem('cart') || '[]'); } catch { cart = []; }

    if (cart.some((c: any) => c.productId === item.id && c.userId === user?._id)) {
      toast.success('Already in your cart');
      return;
    }

    cart.push({
      userId: user?._id,
      productId: item.id,
      quantity: 1,
      name: item.productName,
      price: item.price,
      originalPrice: item.originalPrice,
      couponCode: null,
      couponDiscount: 0,
      stockQuantity: item.inStock ? 1 : 0,
      productImages: item.image ? [item.image] : [],
      color: '',
      size: '',
      sku: '',
      innerSlug: '',
      innerSubSlug: '',
    });
    localStorage.setItem('cart', JSON.stringify(cart));
    window.dispatchEvent(new Event('cartUpdated'));
    toast.success('Added to cart!');
  };

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab) {
      setSelectedSection(tab);
    }
  }, [searchParams]);

  useEffect(() => {
    const controller = new AbortController();

    if (selectedSection === 'inquiries' && user?.email) {
      fetchInquiries(controller.signal);
    } else if (selectedSection === 'cards') {
      fetchSavedCards(controller.signal);
    } else if (selectedSection === 'coupons') {
      fetchCoupons(controller.signal);
    } else if (selectedSection === 'reviews') {
      fetchReviews(controller.signal);
    } else if (selectedSection === 'notifications') {
      fetchNotifications(controller.signal);
    } else if (selectedSection === 'wishlist') {
      fetchWishlist(controller.signal);
    }

    return () => {
      controller.abort();
    };
  }, [selectedSection, user?.email]);

  if (!isInitialized) {
    return <Loading />;
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-800 mb-4">Please Login</h1>
          <Link href="/login" className="text-blue-600 hover:underline">
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="w-full px-4 py-6">
        <div className="lg:hidden mb-4">
          <div className="bg-white rounded-lg shadow-sm p-4 flex items-center justify-between border border-gray-200">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-gradient-to-br from-[#F6550C] to-[#EA580C] rounded-full flex items-center justify-center mr-3">
                <User className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Hello,</p>
                <p className="font-semibold text-[#0A3D62]">{user?.name}</p>
              </div>
            </div>
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
              className="p-2 hover:bg-[#F6550C]/10 rounded-md text-[#0A3D62]"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <div className="flex gap-6">
          <UserSidebar
            isOpen={isMobileMenuOpen}
            setIsOpen={setIsMobileMenuOpen}
            selectedSection={selectedSection}
            setSelectedSection={setSelectedSection}
          />

          {isMobileMenuOpen && (
            <div
              className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-40"
              onClick={() => setIsMobileMenuOpen(false)}
            />
          )}

          <div className="flex-1 bg-white rounded-lg shadow-sm p-4 lg:p-6 border border-gray-200">
            {selectedSection === "profile" && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h1 className="text-2xl font-semibold text-[#0A3D62]">Personal Information</h1>
                  <div className="flex gap-2">
                    {isEditing ? (
                      <>
                        <button
                          onClick={() => setIsEditing(false)}
                          className="text-gray-600 hover:text-gray-700 font-medium text-sm flex items-center px-3 py-1 border rounded"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleSave}
                          disabled={isLoading}
                          className="text-white bg-[#F6550C] hover:bg-[#EA580C] font-medium text-sm flex items-center px-3 py-1 rounded disabled:opacity-50 transition-colors"
                        >
                          <Save className="w-4 h-4 mr-1" />
                          {isLoading ? 'Saving...' : 'Save'}
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => setIsEditing(true)}
                        className="text-accent-orange-dark hover:text-orange-800 font-medium text-sm flex items-center transition-colors"
                      >
                        <Edit className="w-4 h-4 mr-1" />
                        Edit
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-sm text-gray-600 mb-1">Full Name</label>
                      <input
                        type="text"
                        value={isEditing ? formData.name : user.name || ''}
                        onChange={(e) => handleInputChange('name', e.target.value)}
                        className={`w-full p-3 border border-gray-300 rounded-md ${isEditing ? 'bg-white' : 'bg-gray-50'}`}
                        readOnly={!isEditing}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm text-gray-600 mb-1">Your Gender</label>
                    <div className="flex flex-col sm:flex-row gap-4">
                      <label className="flex items-center">
                        <input
                          type="radio"
                          name="gender"
                          value="male"
                          checked={formData.gender === 'male'}
                          onChange={(e) => handleInputChange('gender', e.target.value)}
                          disabled={!isEditing}
                          className="mr-2"
                        />
                        Male
                      </label>
                      <label className="flex items-center">
                        <input
                          type="radio"
                          name="gender"
                          value="female"
                          checked={formData.gender === 'female'}
                          onChange={(e) => handleInputChange('gender', e.target.value)}
                          disabled={!isEditing}
                          className="mr-2"
                        />
                        Female
                      </label>
                    </div>
                  </div>

                  <div>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-1 gap-2">
                      <label className="block text-sm text-gray-600">Email Address</label>
                      <button className="text-accent-orange-dark hover:text-orange-800 font-medium text-sm flex items-center self-start sm:self-auto transition-colors">
                        <Edit className="w-4 h-4 mr-1" />
                        Edit
                      </button>
                    </div>
                    <input
                      type="email"
                      value={user.email}
                      className="w-full p-3 border border-gray-300 rounded-md bg-gray-50"
                      readOnly
                    />
                  </div>

                  <div>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-1 gap-2">
                      <label className="block text-sm text-gray-600">Mobile Number</label>
                      {phoneChangeStep === 'idle' && (
                        <button
                          onClick={handleStartPhoneChange}
                          className="text-accent-orange-dark hover:text-orange-800 font-medium text-sm flex items-center self-start sm:self-auto transition-colors"
                        >
                          <Edit className="w-4 h-4 mr-1" />
                          Change
                        </button>
                      )}
                    </div>

                    {phoneChangeStep === 'idle' && (
                      <input
                        type="tel"
                        value={(user.phone && ['Not provided', 'google-auth'].includes(user.phone)) ? '' : (user.phone || '')}
                        placeholder="Not added yet"
                        className="w-full p-3 border border-gray-300 rounded-md bg-gray-50"
                        readOnly
                      />
                    )}

                    {phoneChangeStep === 'enter-phone' && (
                      <div className="space-y-2">
                        <input
                          type="tel"
                          value={newPhoneInput}
                          onChange={(e) => setNewPhoneInput(e.target.value)}
                          placeholder="Enter new mobile number"
                          className="w-full p-3 border border-gray-300 rounded-md bg-white"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={handleSendPhoneOtp}
                            disabled={phoneChangeLoading}
                            className="px-4 py-2 bg-[#F6550C] text-white rounded-md text-sm font-medium disabled:opacity-50"
                          >
                            {phoneChangeLoading ? 'Sending...' : 'Send OTP'}
                          </button>
                          <button
                            onClick={handleCancelPhoneChange}
                            className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {phoneChangeStep === 'enter-otp' && (
                      <div className="space-y-2">
                        <p className="text-sm text-gray-600">Enter the OTP sent to {newPhoneInput}</p>
                        <input
                          type="text"
                          value={phoneOtpInput}
                          onChange={(e) => setPhoneOtpInput(e.target.value)}
                          placeholder="6-digit OTP"
                          maxLength={6}
                          className="w-full p-3 border border-gray-300 rounded-md bg-white"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={handleConfirmPhoneOtp}
                            disabled={phoneChangeLoading}
                            className="px-4 py-2 bg-[#F6550C] text-white rounded-md text-sm font-medium disabled:opacity-50"
                          >
                            {phoneChangeLoading ? 'Confirming...' : 'Confirm'}
                          </button>
                          <button
                            onClick={handleCancelPhoneChange}
                            className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h3 className="font-semibold text-gray-800 mb-3">FAQs</h3>
                    <div className="space-y-3 text-sm text-gray-600">
                      <div>
                        <p className="font-medium text-gray-800">What happens when I update my email address (or mobile number)?</p>
                        <p>Your login email id (or mobile number) changes, likewise. You'll receive all your account related communication on your updated email address (or mobile number).</p>
                      </div>
                      <div>
                        <p className="font-medium text-gray-800">When will my account be updated with the new email address (or mobile number)?</p>
                        <p>It happens as soon as you confirm the verification code sent to your email (or mobile) and save the changes.</p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 border-t">
                    <div className="flex flex-col sm:flex-row gap-4">
                      <button className="text-red-600 hover:text-red-700 font-medium text-sm">
                        Deactivate Account
                      </button>
                      <button className="text-red-600 hover:text-red-700 font-medium text-sm">
                        Delete Account
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {selectedSection === "inquiries" && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h1 className="text-2xl font-semibold text-gray-800">My Bulk Inquiries</h1>
                  <div className="flex gap-2">
                    <span className="text-sm text-gray-600">Email: {user.email}</span>
                    <button
                      onClick={() => fetchInquiries()}
                      className="text-blue-600 hover:text-blue-700 font-medium text-sm flex items-center px-3 py-1 border rounded"
                    >
                      Refresh
                    </button>
                  </div>
                </div>

                <div className="mb-4 text-sm text-gray-600">
                  Found {inquiries.length} inquiries
                </div>

                {loading.inquiries ? (
                  <div className="text-center py-8">Loading inquiries...</div>
                ) : inquiries.length > 0 ? (
                  <div className="space-y-4">
                    {inquiries.map((inquiry: any) => (
                      <div key={inquiry._id} className="bg-white border rounded-lg p-4 shadow-sm">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h3 className="font-semibold text-gray-800">{inquiry.productName}</h3>
                            <p className="text-sm text-gray-600">{inquiry.productCategory}</p>
                          </div>
                          <span className={`px-2 py-1 text-xs rounded-full ${inquiry.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                            inquiry.status === 'contacted' ? 'bg-blue-100 text-blue-800' :
                              'bg-green-100 text-green-800'
                            }`}>
                            {inquiry.status}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="font-medium">Quantity:</span> {inquiry.quantity}
                          </div>
                          <div>
                            <span className="font-medium">Date:</span> {formatDate(inquiry.createdAt)}
                          </div>
                        </div>
                        {inquiry.message && (
                          <div className="mt-3 p-3 bg-gray-50 rounded text-sm">
                            <span className="font-medium">Message:</span> {inquiry.message}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <MessageSquare className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                    <h3 className="text-lg font-semibold text-gray-600 mb-2">No Inquiries Yet</h3>
                    <p className="text-gray-500">You haven't made any bulk inquiries yet.</p>
                  </div>
                )}
              </div>
            )}

            {selectedSection === "cards" && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h1 className="text-2xl font-semibold text-gray-800">Saved Cards</h1>
                  <button className="text-blue-600 hover:text-blue-700 font-medium text-sm flex items-center px-3 py-1 border rounded">
                    <CreditCard className="w-4 h-4 mr-1" />
                    Add New Card
                  </button>
                </div>

                {loading.data ? (
                  <div className="text-center py-8">Loading cards...</div>
                ) : savedCards.length > 0 ? (
                  <div className="space-y-4">
                    {savedCards.map((card: any) => (
                      <div key={card.id} className="bg-white border rounded-lg p-4 shadow-sm">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center">
                            <CreditCard className="w-8 h-8 text-blue-600 mr-3" />
                            <div>
                              <p className="font-semibold">{card.cardNumber}</p>
                              <p className="text-sm text-gray-600">{card.cardType} • Expires {card.expiryDate}</p>
                            </div>
                          </div>
                          <button className="text-red-600 hover:text-red-700 text-sm">
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <CreditCard className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                    <h3 className="text-lg font-semibold text-gray-600 mb-2">No Saved Cards</h3>
                    <p className="text-gray-500">Add a card to make payments faster.</p>
                  </div>
                )}
              </div>
            )}

            {selectedSection === "coupons" && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h1 className="text-2xl font-semibold text-gray-800">My Coupons</h1>
                </div>

                {loading.data ? (
                  <div className="text-center py-8">Loading coupons...</div>
                ) : coupons.length > 0 ? (
                  <div className="space-y-4">
                    {coupons.map((coupon: any) => (
                      <div key={coupon._id || coupon.id} className={`border rounded-lg p-4 shadow-sm ${coupon.isActive ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'
                        }`}>
                        <div className="flex justify-between items-start">
                          <div className="flex items-center">
                            <Gift className="w-8 h-8 text-green-600 mr-3" />
                            <div>
                              <p className="font-semibold text-lg">{coupon.code}</p>
                              <p className="text-sm text-gray-600">
                                {coupon.discountType === 'percentage' ? `${coupon.discountValue}% OFF` : `₹${coupon.discountValue} OFF`}
                              </p>
                              <p className="text-xs text-gray-500">
                                Min Total: ₹{formatPrice(coupon.minOrderAmount || coupon.minOrderValue || 0)}
                                {coupon.perUserLimit ? ` • ${coupon.perUserLimit} uses per user` : ''}
                                {coupon.expiresAt || coupon.expiryDate ? ` • Expires: ${formatDate(coupon.expiresAt || coupon.expiryDate)}` : ''}
                              </p>
                              {coupon.code === 'DIWALI300' && (
                                <p className="text-xs font-medium text-orange-600 mt-1">
                                  🪔 Diwali Special Welcome Voucher (3x ₹300 OFF on Total &gt; ₹4,999)
                                </p>
                              )}
                              {coupon.description && (
                                <p className="text-xs text-gray-600 mt-1">{coupon.description}</p>
                              )}
                            </div>
                          </div>
                          <span className={`px-2 py-1 text-xs rounded-full ${coupon.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                            }`}>
                            {coupon.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Gift className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                    <h3 className="text-lg font-semibold text-gray-600 mb-2">No Coupons Available</h3>
                    <p className="text-gray-500">Check back later for exciting offers!</p>
                  </div>
                )}
              </div>
            )}

            {selectedSection === "reviews" && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h1 className="text-2xl font-semibold text-gray-800">My Reviews & Ratings</h1>
                </div>

                {loading.data ? (
                  <div className="text-center py-8">Loading reviews...</div>
                ) : reviews.length > 0 ? (
                  <div className="space-y-4">
                    {reviews.map((review: any) => (
                      <div key={review._id || review.id} className="bg-white border rounded-lg p-4 shadow-sm">
                        <div className="flex items-start">
                          <img
                            src={getOptimizedImageUrl(review.productDetails?.productImages?.[0] || review.productImage, '400') || '/logo1.png'}
                            alt={review.productDetails?.name || review.productName ? `${review.productDetails?.name || review.productName} review item` : 'Reviewed Product'}
                            title={review.productDetails?.name || review.productName ? `${review.productDetails?.name || review.productName} review item` : 'Reviewed Product'}
                            className="w-16 h-16 object-cover rounded mr-4"
                          />
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-800">
                              {review.productDetails?.name || review.productName || 'Product'}
                            </h3>
                            <div className="flex items-center mt-1">
                              {[...Array(5)].map((_, i) => (
                                <Star key={i} className={`w-4 h-4 ${i < review.rating ? 'text-yellow-400 fill-current' : 'text-gray-300'
                                  }`} />
                              ))}
                              <span className="ml-2 text-sm text-gray-600">{review.rating}/5</span>
                            </div>
                            <p className="text-gray-700 mt-2">{review.comment}</p>
                            <p className="text-xs text-gray-500 mt-2">
                              {formatDate(review.createdAt || review.date)}
                            </p>
                            {review.media && review.media.length > 0 && (
                              <div className="flex gap-2 mt-2">
                                {review.media.slice(0, 3).map((media: any, index: number) => (
                                  <img
                                    key={index}
                                    src={getOptimizedImageUrl(media.url, '400') || media.url}
                                    alt={`${review.productDetails?.name || review.productName || 'Customer'} review photo ${index + 1}`}
                                    title={`${review.productDetails?.name || review.productName || 'Customer'} review photo ${index + 1}`}
                                    className="w-12 h-12 object-cover rounded"
                                  />
                                ))}
                                {review.media.length > 3 && (
                                  <div className="w-12 h-12 bg-gray-200 rounded flex items-center justify-center text-xs text-gray-600">
                                    +{review.media.length - 3}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Star className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                    <h3 className="text-lg font-semibold text-gray-600 mb-2">No Reviews Yet</h3>
                    <p className="text-gray-500">Start shopping and share your experience!</p>
                  </div>
                )}
              </div>
            )}

            {selectedSection === "notifications" && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h1 className="text-2xl font-semibold text-gray-800">All Notifications</h1>
                  <button
                    onClick={markAllNotificationsAsRead}
                    className="text-blue-600 hover:text-blue-700 font-medium text-sm"
                  >
                    Mark all as read
                  </button>
                </div>

                {loading.data ? (
                  <div className="text-center py-8">Loading notifications...</div>
                ) : notifications.length > 0 ? (
                  <div className="space-y-3">
                    {notifications.map((notification: any) => {
                      const isUnread = !(notification.isRead ?? notification.read);
                      return (
                        <div
                          key={notification._id || notification.id}
                          className={`border rounded-lg p-4 shadow-sm cursor-pointer transition-colors ${
                            isUnread ? 'bg-blue-50 border-blue-200' : 'bg-white border-gray-200'
                          }`}
                          onClick={() => isUnread && markNotificationAsRead(notification._id || notification.id)}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex items-start">
                              <Bell className={`w-5 h-5 mt-1 mr-3 flex-shrink-0 ${
                                notification.type === 'order' ? 'text-green-600' :
                                notification.type === 'promotion' ? 'text-accent-orange-dark' :
                                'text-blue-600'
                              }`} />
                              <div>
                                {notification.title && (
                                  <h3 className="font-semibold text-gray-800">{notification.title}</h3>
                                )}
                                <p className="text-gray-700 text-sm mt-1">{notification.message}</p>
                                <p className="text-xs text-gray-500 mt-2">
                                  {formatDate(notification.createdAt || notification.date)}
                                </p>
                              </div>
                            </div>
                            {isUnread && (
                              <div className="w-2.5 h-2.5 bg-blue-600 rounded-full flex-shrink-0 ml-2 mt-1"></div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Bell className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                    <h3 className="text-lg font-semibold text-gray-600 mb-2">No Notifications</h3>
                    <p className="text-gray-500">You're all caught up!</p>
                  </div>
                )}
              </div>
            )}

            {selectedSection === "wishlist" && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h1 className="text-2xl font-semibold text-gray-800">My Wishlist</h1>
                </div>

                {loading.data ? (
                  <div className="text-center py-8">Loading wishlist...</div>
                ) : wishlist.length > 0 ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2 sm:gap-4">
                    {wishlist.map((item: any) => {
                      const discountPercentage = item.originalPrice > item.price
                        ? Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100)
                        : 0;
                      return (
                        <div
                          key={item.id}
                          className="relative bg-white border rounded-lg overflow-hidden shadow hover:shadow-md transition-transform duration-300 hover:scale-[1.03] group"
                        >
                          {discountPercentage > 0 && (
                            <div className="absolute top-1.5 left-1.5 bg-red-600 text-white text-[10px] font-medium px-1.5 py-0.5 rounded z-10">
                              {discountPercentage}% OFF
                            </div>
                          )}

                          <button
                            onClick={() => handleRemoveFromWishlist(item.id)}
                            aria-label="Remove from wishlist"
                            title="Remove from wishlist"
                            className="absolute top-2 right-2 z-10 w-9 h-9 flex items-center justify-center rounded-full bg-white/90 border border-red-300 shadow-sm text-red-500 hover:bg-red-50 transition-colors"
                          >
                            <Heart className="w-4 h-4" fill="currentColor" />
                          </button>

                          <Link href={`/product/${item.urlSlug || (item.productName ? slugify(item.productName) : item.id)}`} className="block">
                            <div className="relative w-full h-24 sm:h-40 bg-white">
                              {item.image ? (
                                <img
                                  src={getOptimizedImageUrl(item.image, '400')}
                                  alt={item.productName ? `${item.productName} in wishlist` : 'Wishlist Product'}
                                  title={item.productName ? `${item.productName} in wishlist` : 'Wishlist Product'}
                                  className="absolute inset-0 w-full h-full object-contain p-2 sm:p-3 group-hover:scale-105 transition-transform duration-300"
                                />
                              ) : (
                                <span className="absolute inset-0 flex items-center justify-center text-gray-400 text-sm">
                                  No Image
                                </span>
                              )}
                            </div>
                          </Link>

                          <div className="p-2 sm:p-3 space-y-0.5">
                            <Link href={`/product/${item.urlSlug || (item.productName ? slugify(item.productName) : item.id)}`}>
                              <p className="text-xs sm:text-sm font-semibold text-gray-800 truncate">
                                {item.productName}
                              </p>
                            </Link>

                            <div className="flex items-center gap-2">
                              <span className="text-accent-orange-dark font-bold">₹{formatPrice(item.price)}</span>
                              {discountPercentage > 0 && (
                                <span className="text-xs text-gray-500 line-through">₹{formatPrice(item.originalPrice)}</span>
                              )}
                            </div>

                            <div className={`text-xs font-semibold ${item.inStock ? 'text-green-500' : 'text-red-500'}`}>
                              {item.inStock ? 'In Stock' : 'Out of Stock'}
                            </div>

                            <button
                              onClick={() => handleAddToCartFromWishlist(item)}
                              disabled={!item.inStock}
                              className={`w-full mt-1 py-1.5 rounded text-xs sm:text-sm font-medium transition-colors ${item.inStock
                                ? 'bg-[#F85606] text-white hover:bg-orange-700'
                                : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                                }`}
                            >
                              Add to Cart
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Heart className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                    <h3 className="text-lg font-semibold text-gray-600 mb-2">Your Wishlist is Empty</h3>
                    <p className="text-gray-500">Add items you love to your wishlist!</p>
                  </div>
                )}
              </div>
            )}

            {selectedSection === "gst" && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h1 className="text-2xl font-semibold text-[#0A3D62]">GST Information</h1>
                  <div className="flex gap-2">
                    {isEditing ? (
                      <>
                        <button
                          onClick={() => setIsEditing(false)}
                          className="text-gray-600 hover:text-gray-700 font-medium text-sm flex items-center px-3 py-1 border border-gray-300 rounded hover:bg-gray-50"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleSave}
                          disabled={isLoading}
                          className="text-white bg-[#F6550C] hover:bg-[#EA580C] font-medium text-sm flex items-center px-3 py-1 rounded disabled:opacity-50 transition-colors"
                        >
                          <Save className="w-4 h-4 mr-1" />
                          {isLoading ? 'Saving...' : 'Save'}
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => setIsEditing(true)}
                        className="text-accent-orange-dark hover:text-orange-800 font-medium text-sm flex items-center transition-colors"
                      >
                        <Edit className="w-4 h-4 mr-1" />
                        Edit
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-gray-600 mb-1">GSTIN *</label>
                      <input
                        type="text"
                        value={isEditing ? formData.gstin : user.gstin || ''}
                        onChange={(e) => handleInputChange('gstin', e.target.value)}
                        className={`w-full p-3 border border-gray-300 rounded-md ${isEditing ? 'bg-white' : 'bg-gray-50'}`}
                        readOnly={!isEditing}
                        placeholder="22AAAAA0000A1Z5"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-600 mb-1">PAN *</label>
                      <input
                        type="text"
                        value={isEditing ? formData.pan : user.pan || ''}
                        onChange={(e) => handleInputChange('pan', e.target.value)}
                        className={`w-full p-3 border border-gray-300 rounded-md ${isEditing ? 'bg-white' : 'bg-gray-50'}`}
                        readOnly={!isEditing}
                        placeholder="AAAAA0000A"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-gray-600 mb-1">CIN</label>
                      <input
                        type="text"
                        value={isEditing ? formData.cin : user.cin || ''}
                        onChange={(e) => handleInputChange('cin', e.target.value)}
                        className={`w-full p-3 border border-gray-300 rounded-md ${isEditing ? 'bg-white' : 'bg-gray-50'}`}
                        readOnly={!isEditing}
                        placeholder="U12345AB1234PTC123456"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-600 mb-1">Company Name</label>
                      <input
                        type="text"
                        value={isEditing ? formData.companyName : user.companyName || ''}
                        onChange={(e) => handleInputChange('companyName', e.target.value)}
                        className={`w-full p-3 border border-gray-300 rounded-md ${isEditing ? 'bg-white' : 'bg-gray-50'}`}
                        readOnly={!isEditing}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm text-gray-600 mb-1">Legal Name</label>
                    <input
                      type="text"
                      value={isEditing ? formData.legalName : user.legalName || ''}
                      onChange={(e) => handleInputChange('legalName', e.target.value)}
                      className={`w-full p-3 border border-gray-300 rounded-md ${isEditing ? 'bg-white' : 'bg-gray-50'}`}
                      readOnly={!isEditing}
                    />
                  </div>

                  <div className="bg-[#F6550C]/5 p-4 rounded-lg border border-[#F6550C]/20">
                    <h3 className="font-semibold text-[#0A3D62] mb-2">Billing Address</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm text-gray-600 mb-1">Name</label>
                        <input
                          type="text"
                          value={isEditing ? formData.billingAddress.name : user.billingAddress?.name || ''}
                          onChange={(e) => handleInputChange('billingAddress.name', e.target.value)}
                          className={`w-full p-2 border border-gray-300 rounded-md ${isEditing ? 'bg-white' : 'bg-gray-50'}`}
                          readOnly={!isEditing}
                        />
                      </div>
                      <div>
                        <label className="block text-sm text-gray-600 mb-1">Phone</label>
                        <input
                          type="text"
                          value={isEditing ? formData.billingAddress.phone : user.billingAddress?.phone || ''}
                          onChange={(e) => handleInputChange('billingAddress.phone', e.target.value)}
                          className={`w-full p-2 border border-gray-300 rounded-md ${isEditing ? 'bg-white' : 'bg-gray-50'}`}
                          readOnly={!isEditing}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-sm text-gray-600 mb-1">Address</label>
                        <input
                          type="text"
                          value={isEditing ? formData.billingAddress.address : user.billingAddress?.address || ''}
                          onChange={(e) => handleInputChange('billingAddress.address', e.target.value)}
                          className={`w-full p-2 border border-gray-300 rounded-md ${isEditing ? 'bg-white' : 'bg-gray-50'}`}
                          readOnly={!isEditing}
                        />
                      </div>
                      <div>
                        <label className="block text-sm text-gray-600 mb-1">City</label>
                        <input
                          type="text"
                          value={isEditing ? formData.billingAddress.city : user.billingAddress?.city || ''}
                          onChange={(e) => handleInputChange('billingAddress.city', e.target.value)}
                          className={`w-full p-2 border border-gray-300 rounded-md ${isEditing ? 'bg-white' : 'bg-gray-50'}`}
                          readOnly={!isEditing}
                        />
                      </div>
                      <div>
                        <label className="block text-sm text-gray-600 mb-1">State</label>
                        <input
                          type="text"
                          value={isEditing ? formData.billingAddress.state : user.billingAddress?.state || ''}
                          onChange={(e) => handleInputChange('billingAddress.state', e.target.value)}
                          className={`w-full p-2 border border-gray-300 rounded-md ${isEditing ? 'bg-white' : 'bg-gray-50'}`}
                          readOnly={!isEditing}
                        />
                      </div>
                      <div>
                        <label className="block text-sm text-gray-600 mb-1">Pincode</label>
                        <input
                          type="text"
                          value={isEditing ? formData.billingAddress.pincode : user.billingAddress?.pincode || ''}
                          onChange={(e) => handleInputChange('billingAddress.pincode', e.target.value)}
                          className={`w-full p-2 border border-gray-300 rounded-md ${isEditing ? 'bg-white' : 'bg-gray-50'}`}
                          readOnly={!isEditing}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {!['profile', 'gst', 'inquiries', 'cards', 'coupons', 'reviews', 'notifications', 'wishlist'].includes(selectedSection) && (
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <Package className="w-16 h-16 mx-auto" />
                </div>
                <h2 className="text-xl font-semibold text-gray-600 mb-2">
                  Coming Soon
                </h2>
                <p className="text-gray-500">This section is coming soon...</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="w-8 h-8 border-4 border-[#F6550C] border-t-transparent rounded-full animate-spin"></div>
        </div>
      }
    >
      <ProfilePageContent />
    </Suspense>
  );
}