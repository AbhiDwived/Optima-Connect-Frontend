"use client";

import { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import WithAuth from "@/lib/utils/withAuth";
import Image from "next/image";
import { Edit, Trash2, Search, Plus, Upload, X, Tag, Sparkles } from "lucide-react";
import { uploadImageToS3 } from "@/lib/utils/s3Upload";

interface Brand {
  _id: string;
  name: string;
  slug: string;
  logo: string;
  description?: string;
  status?: "active" | "inactive";
  createdAt?: string;
}

const BrandsPage = () => {
  const token = useSelector((state: RootState) => state.auth.token);

  const getAuthHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = {};
    if (token && token !== "cookie-session") {
      headers["Authorization"] = `Bearer ${token}`;
    }
    if (typeof document !== "undefined") {
      const csrf = document.cookie
        .split("; ")
        .find((part) => part.startsWith("ig_csrf="))
        ?.split("=")[1];
      if (csrf) {
        headers["X-CSRF-Token"] = decodeURIComponent(csrf);
      }
    }
    return headers;
  };

  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [newBrand, setNewBrand] = useState({
    name: "",
    slug: "",
    logo: "",
  });
  const [editingBrand, setEditingBrand] = useState<Brand | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    logo: "",
  });

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [uploading, setUploading] = useState(false);
  const [editSelectedFile, setEditSelectedFile] = useState<File | null>(null);
  const [editPreviewUrl, setEditPreviewUrl] = useState<string>("");

  const fetchBrands = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/brand`);
      const data = await res.json();
      setBrands(Array.isArray(data.data) ? data.data : []);
    } catch {
      setBrands([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBrands();
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        toast.error("Please select a valid image file (PNG, JPG, SVG, WebP)");
        return;
      }
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleEditFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        toast.error("Please select a valid image file");
        return;
      }
      setEditSelectedFile(file);
      setEditPreviewUrl(URL.createObjectURL(file));
    }
  };

  const uploadImage = async (file: File): Promise<string | null> => {
    setUploading(true);
    try {
      const imageUrl = await uploadImageToS3(file, "brands");
      toast.success("Logo uploaded successfully!");
      return imageUrl;
    } catch {
      toast.error("Failed to upload image. Please try again.");
      return null;
    } finally {
      setUploading(false);
    }
  };

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newBrand.name || !newBrand.slug) {
      toast.error("Brand name and slug are required");
      return;
    }

    let logoUrl = newBrand.logo;

    if (selectedFile) {
      const uploadedUrl = await uploadImage(selectedFile);
      if (!uploadedUrl) {
        toast.error("Failed to upload image. Please try again.");
        return;
      }
      logoUrl = uploadedUrl;
    }

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/brand`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          ...newBrand,
          logo: logoUrl,
        }),
      });

      if (res.ok) {
        toast.success("Brand created successfully!");
        setNewBrand({ name: "", slug: "", logo: "" });
        setSelectedFile(null);
        setPreviewUrl("");
        setShowForm(false);
        fetchBrands();
      } else {
        const errorData = await res.json().catch(() => ({}));
        toast.error(`Failed to create brand: ${errorData.message || "Unknown error"}`);
      }
    } catch {
      toast.error("Failed to create brand");
    }
  };

  const startEdit = (brand: Brand) => {
    setEditingBrand(brand);
    setEditForm({
      name: brand.name,
      logo: brand.logo,
    });
    setEditPreviewUrl(brand.logo);
    setEditSelectedFile(null);
  };

  const cancelEdit = () => {
    setEditingBrand(null);
    setEditForm({ name: "", logo: "" });
    setEditSelectedFile(null);
    setEditPreviewUrl("");
  };

  const saveEdit = async () => {
    if (!editingBrand || !editForm.name) return;

    let logoUrl = editForm.logo;

    if (editSelectedFile) {
      const uploadedUrl = await uploadImage(editSelectedFile);
      if (!uploadedUrl) {
        toast.error("Failed to upload image. Please try again.");
        return;
      }
      logoUrl = uploadedUrl;
    }

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/brand/${editingBrand._id}`, {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          name: editForm.name,
          logo: logoUrl,
          slug: generateSlug(editForm.name),
        }),
      });

      if (res.ok) {
        toast.success("Brand updated successfully");
        cancelEdit();
        fetchBrands();
      } else {
        toast.error("Failed to update brand");
      }
    } catch {
      toast.error("Failed to update brand");
    }
  };

  const deleteBrand = async (brandId: string) => {
    if (!confirm("Are you sure you want to delete this brand?")) return;

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/brand/${brandId}`, {
        method: "DELETE",
        credentials: "include",
        headers: getAuthHeaders(),
      });

      if (res.ok) {
        toast.success("Brand deleted successfully");
        fetchBrands();
      } else {
        toast.error("Failed to delete brand");
      }
    } catch {
      toast.error("Failed to delete brand");
    }
  };

  const filteredBrands = brands.filter((brand) => {
    const matchesSearch =
      brand.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      brand.slug.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  if (loading) {
    return (
      <div className="p-4 sm:p-6 w-full space-y-6 animate-pulse">
        <div className="flex justify-between items-center">
          <div className="h-8 bg-gray-200 rounded w-64"></div>
          <div className="h-10 bg-gray-200 rounded-lg w-36"></div>
        </div>
        <div className="h-12 bg-gray-200 rounded-lg w-full"></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-56 bg-gray-200 rounded-xl"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 w-full">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4 sm:mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2">
            <span>All Brands Management</span>
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Manage, create, and organize official marketplace brands and logos
          </p>
        </div>

        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-gradient-to-r from-[#F6550C] to-orange-600 text-white px-4 py-2.5 rounded-lg flex items-center gap-2 hover:from-orange-600 hover:to-orange-700 transition-all duration-200 shadow-md hover:shadow-lg text-sm font-medium whitespace-nowrap"
        >
          {showForm ? (
            <>
              <X size={16} />
              Cancel
            </>
          ) : (
            <>
              <Plus size={16} />
              Add Brand
            </>
          )}
        </button>
      </div>

      {/* Add Brand Form Card */}
      {showForm && (
        <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-200 mb-4 sm:mb-6 w-full transition-all">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-100">
            <Sparkles className="w-5 h-5 text-orange-500" />
            <h2 className="text-base sm:text-lg font-semibold text-gray-900">Add New Brand</h2>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Brand Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={newBrand.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setNewBrand({
                    ...newBrand,
                    name,
                    slug: generateSlug(name),
                  });
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#F6550C] focus:border-transparent transition-all"
                placeholder="e.g., Apple, Samsung, Havells"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Slug <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={newBrand.slug}
                onChange={(e) => setNewBrand({ ...newBrand, slug: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#F6550C] focus:border-transparent transition-all"
                placeholder="e.g., apple"
                required
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-1 xl:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Brand Logo
              </label>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <label className="flex-1 cursor-pointer">
                    <div className="w-full p-2.5 border-2 border-dashed border-gray-300 rounded-lg hover:border-orange-500 transition-colors flex items-center justify-center gap-2 bg-gray-50 hover:bg-orange-50/40">
                      <Upload className="w-4 h-4 text-gray-500" />
                      <span className="text-xs sm:text-sm text-gray-600 truncate">
                        {selectedFile ? selectedFile.name : "Choose logo image"}
                      </span>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                  </label>
                  {selectedFile && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        setPreviewUrl("");
                      }}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-red-200"
                      title="Remove selected file"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                {previewUrl && (
                  <div className="relative w-full h-28 bg-gray-50 rounded-lg overflow-hidden flex items-center justify-center border border-gray-200 p-2">
                    <Image
                      src={previewUrl}
                      alt="Preview"
                      fill
                      className="object-contain p-2"
                      unoptimized
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="sm:col-span-2 lg:col-span-3 xl:col-span-4 pt-2">
              <button
                type="submit"
                disabled={uploading}
                className="bg-gradient-to-r from-[#F6550C] to-orange-600 text-white px-6 py-2.5 rounded-lg hover:from-orange-600 hover:to-orange-700 shadow-md transition-all font-medium text-sm flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {uploading ? (
                  "Uploading Logo..."
                ) : (
                  <>
                    <Plus size={16} />
                    Create Brand
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search & Stats Bar */}
      <div className="mb-4 sm:mb-6 flex flex-col sm:flex-row gap-3 w-full">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search brands by name or slug..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg w-full text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#F6550C] focus:border-transparent shadow-2xs"
          />
        </div>
      </div>

      {/* Brands Card Grid */}
      <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-200 w-full">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100">
          <h2 className="text-base sm:text-lg font-semibold text-gray-900 flex items-center gap-2">
            <span>All Brands</span>
            <span className="text-xs bg-orange-100 text-orange-700 font-bold px-2 py-0.5 rounded-full">
              {filteredBrands.length}
            </span>
          </h2>
        </div>

        {filteredBrands.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-4xl mb-3">🏷️</div>
            <p className="text-gray-600 font-medium">No brands found.</p>
            <p className="text-xs text-gray-400 mt-1">
              Try adjusting your search query or click &apos;Add Brand&apos; to create one.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
            {filteredBrands.map((brand) => (
              <div
                key={brand._id}
                className="group border border-gray-200 rounded-xl p-4 hover:shadow-md hover:border-orange-200 transition-all duration-200 flex flex-col justify-between bg-white"
              >
                <div>
                  {/* Brand Logo Container */}
                  <div className="relative w-full h-32 bg-gray-50 rounded-lg mb-3 overflow-hidden flex items-center justify-center border border-gray-100 group-hover:border-orange-100 transition-colors">
                    {brand.logo ? (
                      <Image
                        src={brand.logo}
                        alt={brand.name}
                        fill
                        className="object-contain p-3 group-hover:scale-105 transition-transform duration-200"
                        unoptimized
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-gray-400 gap-1">
                        <Tag className="w-6 h-6 stroke-1" />
                        <span className="text-xs">No Logo</span>
                      </div>
                    )}
                  </div>

                  {/* Edit Form or Brand Details */}
                  {editingBrand?._id === brand._id ? (
                    <div className="space-y-2.5">
                      <input
                        type="text"
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        className="w-full px-2.5 py-1.5 border border-gray-300 rounded-md text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-[#F6550C]"
                        placeholder="Brand name"
                        autoFocus
                      />

                      <div className="space-y-2">
                        <div className="flex items-center gap-1.5">
                          <label className="flex-1 cursor-pointer">
                            <div className="w-full p-2 border-2 border-dashed border-gray-300 rounded-md text-xs hover:border-orange-500 transition-colors flex items-center justify-center gap-1.5 bg-gray-50">
                              <Upload className="w-3.5 h-3.5 text-gray-500" />
                              <span className="text-[11px] text-gray-600 truncate">
                                {editSelectedFile ? editSelectedFile.name : "Change logo"}
                              </span>
                            </div>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleEditFileSelect}
                              className="hidden"
                            />
                          </label>
                          {editSelectedFile && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditSelectedFile(null);
                                setEditPreviewUrl(editForm.logo);
                              }}
                              className="p-1 text-red-600 hover:bg-red-50 rounded"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {editPreviewUrl && (
                          <div className="relative w-full h-16 bg-gray-50 rounded-md overflow-hidden flex items-center justify-center border border-gray-200 p-1">
                            <Image
                              src={editPreviewUrl}
                              alt="Preview"
                              fill
                              className="object-contain p-1"
                              unoptimized
                            />
                          </div>
                        )}
                      </div>

                      <div className="flex gap-2 pt-1">
                        <button
                          onClick={saveEdit}
                          disabled={uploading}
                          className="bg-emerald-600 text-white px-3 py-1.5 rounded-md text-xs font-medium hover:bg-emerald-700 flex-1 transition-colors disabled:opacity-50"
                        >
                          {uploading ? "Saving..." : "Save"}
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="bg-gray-100 text-gray-700 px-3 py-1.5 rounded-md text-xs font-medium hover:bg-gray-200 border border-gray-200 flex-1 transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <h3 className="font-semibold text-sm sm:text-base text-gray-900 truncate" title={brand.name}>
                        {brand.name}
                      </h3>
                      <p className="text-xs text-gray-500 font-mono truncate mt-0.5" title={brand.slug}>
                        {brand.slug}
                      </p>
                    </div>
                  )}
                </div>

                {/* Card Action Buttons (when not in edit mode) */}
                {editingBrand?._id !== brand._id && (
                  <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-100">
                    <button
                      onClick={() => startEdit(brand)}
                      className="text-blue-600 hover:text-blue-800 hover:bg-blue-50 border border-blue-200 rounded-lg py-1.5 px-2 text-xs font-medium flex items-center gap-1 justify-center transition-colors flex-1"
                    >
                      <Edit size={13} />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={() => deleteBrand(brand._id)}
                      className="text-red-600 hover:text-red-800 hover:bg-red-50 border border-red-200 rounded-lg py-1.5 px-2 text-xs font-medium flex items-center gap-1 justify-center transition-colors flex-1"
                    >
                      <Trash2 size={13} />
                      <span>Delete</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["admin"]}>
      <BrandsPage />
    </WithAuth>
  );
}