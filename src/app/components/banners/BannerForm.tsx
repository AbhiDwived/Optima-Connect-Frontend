"use client";

import React, { useState, useEffect } from "react";
import { Upload } from "lucide-react";
import { BannerType, BANNER_REQUIREMENTS } from "./types";

interface BannerFormProps {
  bannerType: BannerType;
  formData: any;
  setFormData: (data: any) => void;
  previewUrl: string;
  handleFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  editingBanner: any;
}

const BannerForm: React.FC<BannerFormProps> = ({
  bannerType,
  formData,
  setFormData,
  previewUrl,
  handleFileSelect,
  editingBanner
}) => {
  const [categories, setCategories] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  const [sellers, setSellers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const requirements = BANNER_REQUIREMENTS[bannerType];
  const isFieldVisible = (field: string) => requirements.required.includes(field) || requirements.optional.includes(field);
  const isImageRequired = requirements.imageSize !== 'Not required';

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        if (isFieldVisible('categoryId')) {
          const catResponse = await fetch('/api/categories');
          const catData = await catResponse.json();
          if (catData.success) setCategories(catData.data);
        }

        if (isFieldVisible('brandId')) {
          const brandResponse = await fetch('/api/brands');
          const brandData = await brandResponse.json();
          if (brandData.success && Array.isArray(brandData.data)) {
            const sortedBrands = [...brandData.data].sort((a: any, b: any) =>
              (a.name || '').localeCompare(b.name || '')
            );
            setBrands(sortedBrands);
          }
        }
        
        if (isFieldVisible('sellerId')) {
          const sellerResponse = await fetch('/api/sellers');
          const sellerData = await sellerResponse.json();
          if (sellerData.success) setSellers(sellerData.data);
        }
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [bannerType]);

  return (
    <div className="space-y-4">
      <div className="bg-blue-50 p-3 rounded-lg">
        <p className="text-sm text-blue-800 font-medium">{requirements.description}</p>
        <p className="text-xs text-blue-600 mt-1">Recommended size: {requirements.imageSize}</p>
      </div>

      {isFieldVisible('title') && (
        <input
          type="text"
          placeholder="Title"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          className="w-full p-2 border rounded"
        />
      )}

      {isFieldVisible('subtitle') && (
        <textarea
          placeholder="Subtitle"
          value={formData.subtitle}
          onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
          className="w-full p-2 border rounded"
        />
      )}

      {isImageRequired && (
        <div className="space-y-2">
          <label className="block text-sm font-medium">Banner Image</label>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="w-full p-2 border rounded"
          />
          {previewUrl && (
            <img src={previewUrl} alt="Banner Preview" title="Banner Preview" className="w-full h-32 object-cover rounded" />
          )}
        </div>
      )}

      {(isFieldVisible('buttonText') || isFieldVisible('buttonLink')) && (
        <>
          <input
            type="text"
            placeholder="Button Text"
            value={formData.buttonText}
            onChange={(e) => setFormData({ ...formData, buttonText: e.target.value })}
            className="w-full p-2 border rounded"
          />
          <input
            type="text"
            placeholder="Button Link"
            value={formData.buttonLink}
            onChange={(e) => setFormData({ ...formData, buttonLink: e.target.value })}
            className="w-full p-2 border rounded"
          />
        </>
      )}

      {isFieldVisible('categoryId') && (
        <select
          value={formData.categoryId}
          onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
          className="w-full p-2 border rounded"
          disabled={loading}
        >
          <option value="">{loading ? 'Loading categories...' : 'Select Category'}</option>
          {categories.map((category) => (
            <option key={category._id} value={category._id}>
              {category.name || category.title}
            </option>
          ))}
        </select>
      )}

      {isFieldVisible('brandId') && (
        <select
          value={formData.brandId || ''}
          onChange={(e) => {
            const selectedBrandId = e.target.value;
            const brandObj = brands.find((b) => String(b._id) === selectedBrandId || String(b.slug) === selectedBrandId);
            setFormData({
              ...formData,
              brandId: selectedBrandId,
              brandSlug: brandObj?.slug || formData.brandSlug || '',
            });
          }}
          className="w-full p-2 border rounded"
          disabled={loading}
        >
          <option value="">{loading ? 'Loading brands...' : 'Select Brand'}</option>
          {brands.map((brand) => (
            <option key={brand._id || brand.slug} value={brand._id || brand.slug}>
              {brand.name}
            </option>
          ))}
        </select>
      )}

      {isFieldVisible('sellerId') && (
        <select
          value={formData.sellerId}
          onChange={(e) => setFormData({ ...formData, sellerId: e.target.value })}
          className="w-full p-2 border rounded"
          disabled={loading}
        >
          <option value="">{loading ? 'Loading sellers...' : 'Select Seller'}</option>
          {sellers.map((seller) => (
            <option key={seller.userEmail} value={seller.userEmail}>
              {seller.brand?.name || seller.userEmail}
            </option>
          ))}
        </select>
      )}

      {isFieldVisible('position') && (
        <select
          value={formData.position}
          onChange={(e) => setFormData({ ...formData, position: e.target.value })}
          className="w-full p-2 border rounded"
        >
          <option value="">Select Position</option>
          <option value="left">Left</option>
          <option value="right">Right</option>
          <option value="top">Top</option>
          <option value="bottom">Bottom</option>
          <option value="center">Center</option>
        </select>
      )}

      {isFieldVisible('size') && (
        <select
          value={formData.size}
          onChange={(e) => setFormData({ ...formData, size: e.target.value })}
          className="w-full p-2 border rounded"
        >
          <option value="">Select Size</option>
          <option value="small">Small</option>
          <option value="medium">Medium</option>
          <option value="large">Large</option>
          <option value="full">Full Width</option>
        </select>
      )}

      {isFieldVisible('gridPosition') && (
        <input
          type="number"
          placeholder="Grid Position (1-4)"
          value={formData.gridPosition}
          onChange={(e) => setFormData({ ...formData, gridPosition: parseInt(e.target.value) })}
          className="w-full p-2 border rounded"
          min="1"
          max="4"
        />
      )}

      {(isFieldVisible('startDate') || isFieldVisible('endDate')) && (
        <div className="grid grid-cols-2 gap-2">
          <input
            type={bannerType === BannerType.PROMOTIONAL || bannerType === BannerType.DEAL_OFFER ? "datetime-local" : "date"}
            placeholder="Start Date"
            value={formData.startDate}
            onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
            className="w-full p-2 border rounded"
          />
          <input
            type={bannerType === BannerType.PROMOTIONAL || bannerType === BannerType.DEAL_OFFER ? "datetime-local" : "date"}
            placeholder="End Date"
            value={formData.endDate}
            onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
            className="w-full p-2 border rounded"
          />
        </div>
      )}

      {(isFieldVisible('triggerType') || isFieldVisible('triggerValue')) && (
        <>
          <select
            value={formData.triggerType}
            onChange={(e) => setFormData({ ...formData, triggerType: e.target.value })}
            className="w-full p-2 border rounded"
          >
            <option value="">Select Trigger Type</option>
            <option value="time_delay">Time Delay</option>
            <option value="scroll_percentage">Scroll Percentage</option>
            <option value="exit_intent">Exit Intent</option>
            <option value="page_load">Page Load</option>
          </select>
          <input
            type="number"
            placeholder="Trigger Value (seconds/percentage)"
            value={formData.triggerValue}
            onChange={(e) => setFormData({ ...formData, triggerValue: parseInt(e.target.value) })}
            className="w-full p-2 border rounded"
          />
        </>
      )}

      {isFieldVisible('targetAudience') && (
        <select
          value={formData.targetAudience}
          onChange={(e) => setFormData({ ...formData, targetAudience: e.target.value })}
          className="w-full p-2 border rounded"
        >
          <option value="">Select Target Audience</option>
          <option value="new_visitors">New Visitors</option>
          <option value="returning_customers">Returning Customers</option>
          <option value="cart_abandoners">Cart Abandoners</option>
          <option value="all">All Users</option>
        </select>
      )}

      {bannerType === BannerType.ANNOUNCEMENT_BAR && (
        <div className="space-y-2">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={formData.dismissible}
              onChange={(e) => setFormData({ ...formData, dismissible: e.target.checked })}
            />
            <span className="text-sm">Dismissible</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={formData.autoHide}
              onChange={(e) => setFormData({ ...formData, autoHide: e.target.checked })}
            />
            <span className="text-sm">Auto Hide</span>
          </label>
        </div>
      )}

      {requirements.optional.includes('priority') && (
        <input
          type="number"
          placeholder="Priority (1-10)"
          value={formData.priority}
          onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) })}
          className="w-full p-2 border rounded"
          min="1"
          max="10"
        />
      )}

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-sm font-medium mb-1">Title Color</label>
          <input
            type="color"
            value={formData.titleColor}
            onChange={(e) => setFormData({ ...formData, titleColor: e.target.value })}
            className="w-full h-10 border rounded cursor-pointer"
          />
        </div>
        {isFieldVisible('subtitle') && (
          <div>
            <label className="block text-sm font-medium mb-1">Subtitle Color</label>
            <input
              type="color"
              value={formData.subtitleColor}
              onChange={(e) => setFormData({ ...formData, subtitleColor: e.target.value })}
              className="w-full h-10 border rounded cursor-pointer"
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default BannerForm;