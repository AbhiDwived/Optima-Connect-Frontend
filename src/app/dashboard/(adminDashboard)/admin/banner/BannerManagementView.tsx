"use client";

import { useState, useEffect } from "react";
import { Plus, Edit, Trash2, Eye, EyeOff, Upload } from "lucide-react";
import toast from "react-hot-toast";
import axios from "axios";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import { getClientCsrfToken } from "@/app/lib/AuthSessionBootstrap";
import { Banner, BannerType, BANNER_TYPE_LABELS, BANNER_REQUIREMENTS } from "../../../../components/banners/types";
import BannerForm from "../../../../components/banners/BannerForm";
import { formatDate } from "@/lib/utils/date";
import { uploadImageToS3 } from "@/lib/utils/s3Upload";

export function BannerManagementView() {
  const token = useSelector((state: RootState) => state.auth.token);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [activeTab, setActiveTab] = useState<BannerType>(BannerType.HOMEPAGE_HERO);
  const [formData, setFormData] = useState({
    title: "",
    subtitle: "",
    imageUrl: "",
    bannerUrl: "",
    buttonText: "",
    buttonLink: "",
    titleColor: "#000000",
    subtitleColor: "#666666",
    type: BannerType.HOMEPAGE_HERO,
    position: "",
    size: "",
    priority: 1,
    startDate: "",
    endDate: "",
    displayDuration: 5,
    targetAudience: "",
    categoryId: "",
    brandId: "",
    brandSlug: "",
    sellerId: "",
    triggerType: "",
    triggerValue: 0,
    dismissible: false,
    autoHide: false,
    gridPosition: 1
  });

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || '/api';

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

    let csrf = '';
    try {
      csrf = getClientCsrfToken();
    } catch {}
    if (!csrf && typeof document !== 'undefined') {
      const match = document.cookie.match(/(?:^|;\s*)(?:ig_csrf|csrf_token)=([^;]+)/);
      if (match) csrf = decodeURIComponent(match[1]);
    }
    if (csrf) {
      headers['X-CSRF-Token'] = decodeURIComponent(csrf);
    }
    return headers;
  };

  const [categoryMap, setCategoryMap] = useState<Record<string, string>>({});
  const [brandMap, setBrandMap] = useState<Record<string, string>>({});
  const [sellerMap, setSellerMap] = useState<Record<string, string>>({});

  const fetchMetadata = async () => {
    try {
      const catRes =
        (await axios.get(`${apiUrl}/category`).catch(() => null)) ||
        (await axios.get('/api/categories').catch(() => null));
      const catData = catRes?.data;
      if (catData?.success && Array.isArray(catData.data)) {
        const map: Record<string, string> = {};
        catData.data.forEach((cat: any) => {
          const name = cat.name || cat.title || cat.slug;
          if (cat._id) map[String(cat._id)] = name;
          if (cat.slug) map[String(cat.slug)] = name;
        });
        setCategoryMap((prev) => ({ ...prev, ...map }));
      }
    } catch (err) {
      console.error('Failed to fetch categories:', err);
    }

    try {
      const brandRes =
        (await axios.get(`${apiUrl}/brand?compact=true`).catch(() => null)) ||
        (await axios.get('/api/brands').catch(() => null));
      const brandData = brandRes?.data;
      if (brandData?.success && Array.isArray(brandData.data)) {
        const bMap: Record<string, string> = {};
        brandData.data.forEach((b: any) => {
          const name = b.name || b.slug;
          if (b._id) bMap[String(b._id)] = name;
          if (b.slug) bMap[String(b.slug)] = name;
        });
        setBrandMap((prev) => ({ ...prev, ...bMap }));
      }
    } catch (err) {
      console.error('Failed to fetch brands:', err);
    }

    try {
      const sellerRes =
        (await axios.get(`${apiUrl}/seller`).catch(() => null)) ||
        (await axios.get(`${apiUrl}/sellers`).catch(() => null)) ||
        (await axios.get('/api/sellers').catch(() => null));
      const sellerData = sellerRes?.data;
      if (sellerData?.success && Array.isArray(sellerData.data)) {
        const sMap: Record<string, string> = {};
        sellerData.data.forEach((s: any) => {
          const name =
            s.brand?.name ||
            s.brand?.companyName ||
            s.brand?.address?.companyName ||
            s.userEmail;
          if (s._id) sMap[String(s._id)] = name;
          if (s.userEmail) sMap[String(s.userEmail)] = name;
        });
        setSellerMap((prev) => ({ ...prev, ...sMap }));
      }
    } catch (err) {
      console.error('Failed to fetch sellers:', err);
    }
  };

  const fetchBanners = async () => {
    try {
      setLoading(true);
      const [bannersResponse] = await Promise.all([
        axios.get(`${apiUrl}/banner`, {
          params: { type: activeTab },
          withCredentials: true,
          headers: getAuthHeaders(),
        }),
        fetchMetadata(),
      ]);
      setBanners(bannersResponse.data?.data || []);
    } catch (error: any) {
      console.error("Failed to fetch banners:", error);
      toast.error(error.response?.data?.message || "Failed to fetch banners");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBanners();
  }, [activeTab]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const uploadImage = async (file: File): Promise<string> => {
    const effectiveToken =
      (token && token !== 'cookie-session' ? token : null) ||
      (typeof window !== 'undefined'
        ? localStorage.getItem('accessToken') || localStorage.getItem('token')
        : null);
    return await uploadImageToS3(file, 'banner', effectiveToken || undefined);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setUploading(true);

    try {
      let imageUrl = formData.imageUrl || "";

      if (activeTab === BannerType.HOMEPAGE_HERO) {
        if (!selectedFile && !imageUrl) {
          toast.error("Banner image is required");
          setUploading(false);
          return;
        }
        if (!formData.bannerUrl?.trim()) {
          toast.error("Banner URL is required");
          setUploading(false);
          return;
        }
      }

      if (selectedFile) {
        imageUrl = await uploadImage(selectedFile);
        if (!imageUrl) {
          toast.error("Image upload failed, no URL returned");
          return;
        }
      }

      const bannerData: Record<string, any> = {
        title: formData.title?.trim() || '',
        subtitle: formData.subtitle?.trim() || '',
        buttonText: formData.buttonText?.trim() || '',
        buttonLink: formData.buttonLink?.trim() || '',
        bannerUrl: formData.bannerUrl?.trim() || '',
        imageUrl,
        type: activeTab,
        titleColor: formData.titleColor || '#000000',
        subtitleColor: formData.subtitleColor || '#666666',
        isActive: true,
      };
      if (formData.position) bannerData.position = formData.position;
      if (formData.size) bannerData.size = formData.size;
      if (formData.priority && formData.priority > 0) bannerData.priority = formData.priority;
      if (formData.startDate) bannerData.startDate = formData.startDate;
      if (formData.endDate) bannerData.endDate = formData.endDate;
      if (formData.targetAudience) bannerData.targetAudience = formData.targetAudience;
      if (formData.categoryId?.trim()) bannerData.categoryId = formData.categoryId.trim();
      if (formData.brandId?.trim()) bannerData.brandId = formData.brandId.trim();
      if (formData.brandSlug?.trim()) bannerData.brandSlug = formData.brandSlug.trim();
      if (formData.sellerId?.trim()) bannerData.sellerId = formData.sellerId.trim();
      if (formData.triggerType) bannerData.triggerType = formData.triggerType;
      if (formData.triggerValue && formData.triggerValue > 0) bannerData.triggerValue = formData.triggerValue;
      if (formData.gridPosition && formData.gridPosition > 0) bannerData.gridPosition = formData.gridPosition;
      bannerData.dismissible = formData.dismissible;
      bannerData.autoHide = formData.autoHide;

      console.log('Submitting banner data:', JSON.stringify(bannerData, null, 2));

      const url = editingBanner ? `${apiUrl}/banner/${editingBanner._id}` : `${apiUrl}/banner`;
      const response = editingBanner
        ? await axios.put(url, bannerData, {
            withCredentials: true,
            headers: {
              'Content-Type': 'application/json',
              ...getAuthHeaders(),
            },
          })
        : await axios.post(url, bannerData, {
            withCredentials: true,
            headers: {
              'Content-Type': 'application/json',
              ...getAuthHeaders(),
            },
          });

      if (response.data?.success || response.status === 200 || response.status === 201) {
        toast.success(`Banner ${editingBanner ? "updated" : "created"} successfully`);
        resetForm();
        fetchBanners();
      } else {
        toast.error(response.data?.message || "Failed to save banner");
      }
    } catch (error: any) {
      console.error("Banner save error:", error);
      toast.error(error.response?.data?.message || error.message || "Failed to save banner");
    } finally {
      setUploading(false);
    }
  };

  const toggleBannerStatus = async (id: string) => {
    try {
      const response = await axios.patch(
        `${apiUrl}/banner/${id}/toggle`,
        {},
        {
          withCredentials: true,
          headers: getAuthHeaders(),
        }
      );
      if (response.data?.success || response.status === 200) {
        toast.success("Banner status updated successfully");
      }
      fetchBanners();
    } catch (error: any) {
      console.error("Failed to toggle banner status:", error);
      toast.error(error.response?.data?.message || "Failed to update banner status");
    }
  };

  const deleteBanner = async (id: string) => {
    if (!confirm("Are you sure you want to delete this banner?")) return;

    try {
      const response = await axios.delete(`${apiUrl}/banner/${id}`, {
        withCredentials: true,
        headers: getAuthHeaders(),
      });
      if (response.data?.success || response.status === 200) {
        toast.success("Banner deleted successfully");
        fetchBanners();
      } else {
        toast.error(response.data?.message || "Failed to delete banner");
      }
    } catch (error: any) {
      console.error("Failed to delete banner:", error);
      toast.error(error.response?.data?.message || "Failed to delete banner");
    }
  };

  const resetForm = () => {
    setShowModal(false);
    setEditingBanner(null);
    setSelectedFile(null);
    setPreviewUrl("");
    setFormData({
      title: "",
      subtitle: "",
      imageUrl: "",
      bannerUrl: "",
      buttonText: "",
      buttonLink: "",
      titleColor: "#000000",
      subtitleColor: "#666666",
      type: activeTab,
      position: "",
      size: "",
      priority: 1,
      startDate: "",
      endDate: "",
      displayDuration: 5,
      targetAudience: "",
      categoryId: "",
      brandId: "",
      brandSlug: "",
      sellerId: "",
      triggerType: "",
      triggerValue: 0,
      dismissible: false,
      autoHide: false,
      gridPosition: 1
    });
  };

  const openEditModal = (banner: Banner) => {
    setEditingBanner(banner);
    setFormData({
      title: banner.title,
      subtitle: banner.subtitle || "",
      imageUrl: banner.imageUrl,
      bannerUrl: banner.bannerUrl || "",
      buttonText: banner.buttonText || "",
      buttonLink: banner.buttonLink || "",
      titleColor: banner.titleColor || "#000000",
      subtitleColor: banner.subtitleColor || "#666666",
      type: banner.type,
      position: banner.position || "",
      size: banner.size || "",
      priority: banner.priority || 1,
      startDate: banner.startDate || "",
      endDate: banner.endDate || "",
      displayDuration: banner.displayDuration || 5,
      targetAudience: banner.targetAudience || "",
      categoryId: banner.categoryId || "",
      brandId: banner.brandId || "",
      brandSlug: banner.brandSlug || "",
      sellerId: banner.sellerId || "",
      triggerType: banner.triggerType || "",
      triggerValue: banner.triggerValue || 0,
      dismissible: banner.dismissible || false,
      autoHide: banner.autoHide || false,
      gridPosition: banner.gridPosition || 1
    });
    setPreviewUrl(banner.imageUrl);
    setShowModal(true);
  };

  const filteredBanners = banners.filter(
    (banner) => banner.type === activeTab || (activeTab === BannerType.BRAND && (banner.type as string) === 'subcategory')
  );

  if (loading) return <div className="p-6">Loading...</div>;

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Banner Management</h1>
        <button
          onClick={() => setShowModal(true)}
          className="bg-[#F6550C] text-white px-4 py-2 rounded-lg flex items-center gap-2"
        >
          <Plus size={20} />
          Add {BANNER_TYPE_LABELS[activeTab]}
        </button>
      </div>

      <div className="mb-6 border-b">
        <div className="flex flex-wrap gap-2">
          {Object.values(BannerType)
            .filter((type) => type !== BannerType.SUBCATEGORY)
            .map((type) => (
              <button
                key={type as string}
                onClick={() => setActiveTab(type)}
                className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                  activeTab === type
                    ? "bg-[#F6550C] text-white border-b-2 border-[#F6550C]"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {BANNER_TYPE_LABELS[type]}
              </button>
            ))}
        </div>
      </div>

      <div className="grid gap-6">
        {filteredBanners.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 rounded-lg">
            <p className="text-gray-500">No {BANNER_TYPE_LABELS[activeTab].toLowerCase()} banners found</p>
            <button
              onClick={() => setShowModal(true)}
              className="mt-4 bg-[#F6550C] text-white px-4 py-2 rounded-lg"
            >
              Create First {BANNER_TYPE_LABELS[activeTab]}
            </button>
          </div>
        ) : (
          filteredBanners.map((banner) => (
            <div key={banner._id} className="bg-white rounded-lg shadow-md overflow-hidden">
              <div className="md:flex">
                <div className="md:w-1/3">
                  <img
                    src={banner.imageUrl}
                    alt={banner.title || "Banner"}
                    title={banner.title || "Banner"}
                    className="w-full h-48 md:h-full object-cover"
                  />
                </div>
                <div className="md:w-2/3 p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-bold" style={{ color: banner.titleColor || '#000000' }}>
                        {banner.title?.trim() ||
                          (banner.brandId ? brandMap[banner.brandId?.trim()] || brandMap[banner.brandId] : null) ||
                          (banner.brandSlug ? brandMap[banner.brandSlug?.trim()] || brandMap[banner.brandSlug] : null) ||
                          (banner.categoryId ? categoryMap[banner.categoryId?.trim()] || categoryMap[banner.categoryId] : null) ||
                          (banner.sellerId ? sellerMap[banner.sellerId?.trim()] || sellerMap[banner.sellerId] : null) ||
                          `${BANNER_TYPE_LABELS[banner.type] || 'Banner'}`}
                      </h3>
                      {banner.subtitle?.trim() && (
                        <p style={{ color: banner.subtitleColor || '#666666' }}>{banner.subtitle}</p>
                      )}
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm ${
                      banner.isActive ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                    }`}>
                      {banner.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <div className="mb-4 text-sm space-y-1">
                    {banner.buttonText && <p><strong>Button:</strong> {banner.buttonText}</p>}
                    {banner.buttonLink && <p><strong>Link:</strong> {banner.buttonLink}</p>}
                    {banner.position && <p><strong>Position:</strong> {banner.position}</p>}
                    {banner.size && <p><strong>Size:</strong> {banner.size}</p>}
                    {banner.priority && <p><strong>Priority:</strong> {banner.priority}</p>}
                    {banner.brandId && (
                      <p>
                        <strong>Brand:</strong>{" "}
                        <span className="font-semibold text-purple-700">
                          {brandMap[banner.brandId?.trim()] || brandMap[banner.brandId] || banner.brandId}
                        </span>
                      </p>
                    )}
                    {banner.categoryId && (
                      <p>
                        <strong>Category:</strong>{" "}
                        <span className="font-semibold text-blue-700">
                          {categoryMap[banner.categoryId?.trim()] || categoryMap[banner.categoryId] || banner.categoryId}
                        </span>
                      </p>
                    )}
                    {banner.sellerId && (
                      <p>
                        <strong>Seller:</strong>{" "}
                        <span className="font-semibold text-gray-800">
                          {sellerMap[banner.sellerId?.trim()] || sellerMap[banner.sellerId] || banner.sellerId}
                        </span>
                      </p>
                    )}
                    {banner.triggerType && <p><strong>Trigger:</strong> {banner.triggerType} ({banner.triggerValue})</p>}
                    {banner.startDate && <p><strong>Start:</strong> {formatDate(banner.startDate)}</p>}
                    {banner.endDate && <p><strong>End:</strong> {formatDate(banner.endDate)}</p>}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => toggleBannerStatus(banner._id)}
                      className="flex items-center gap-1 px-3 py-1 bg-blue-500 text-white rounded"
                    >
                      {banner.isActive ? <EyeOff size={16} /> : <Eye size={16} />}
                      {banner.isActive ? "Deactivate" : "Activate"}
                    </button>
                    <button
                      onClick={() => openEditModal(banner)}
                      className="flex items-center gap-1 px-3 py-1 bg-yellow-500 text-white rounded"
                    >
                      <Edit size={16} />
                      Edit
                    </button>
                    <button
                      onClick={() => deleteBanner(banner._id)}
                      className="flex items-center gap-1 px-3 py-1 bg-red-500 text-white rounded"
                    >
                      <Trash2 size={16} />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-4 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4">
              {editingBanner ? `Edit ${BANNER_TYPE_LABELS[activeTab]}` : `Add ${BANNER_TYPE_LABELS[activeTab]}`}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-3">
              <BannerForm
                bannerType={activeTab}
                formData={formData}
                setFormData={setFormData}
                previewUrl={previewUrl}
                handleFileSelect={handleFileSelect}
                editingBanner={editingBanner}
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={uploading}
                  className="flex-1 bg-[#F6550C] text-white py-2 rounded disabled:opacity-50"
                >
                  {uploading ? "Uploading..." : editingBanner ? "Update" : "Create"}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 bg-gray-500 text-white py-2 rounded"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
