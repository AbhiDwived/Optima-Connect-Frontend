"use client";

import { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import WithAuth from "@/lib/utils/withAuth";
import Image from "next/image";
import { Upload, X } from "lucide-react";
import { uploadImageToS3 } from "@/lib/utils/s3Upload";

interface Brand {
  _id: string;
  name: string;
  slug: string;
  logo: string;
}

const BrandsPage = () => {
  const token = useSelector((state: RootState) => state.auth.token);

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

  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [newBrand, setNewBrand] = useState({
    name: "",
    slug: "",
    logo: ""
  });
  const [editingBrand, setEditingBrand] = useState<Brand | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    logo: ""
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
    } catch (error) {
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
      if (!file.type.startsWith('image/')) {
        toast.error("Please select an image file");
        return;
      }
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleEditFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast.error("Please select an image file");
        return;
      }
      setEditSelectedFile(file);
      setEditPreviewUrl(URL.createObjectURL(file));
    }
  };

  const uploadImage = async (file: File): Promise<string | null> => {
    setUploading(true);
    try {
      const imageUrl = await uploadImageToS3(file, 'brands');
      toast.success("Image uploaded successfully!");
      return imageUrl;
    } catch (error) {
      toast.error("Failed to upload image");
      return null;
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newBrand.name || !newBrand.slug) {
      toast.error("Name and slug are required");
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
          logo: logoUrl
        })
      });

      if (res.ok) {
        toast.success("Brand created successfully");
        setNewBrand({ name: "", slug: "", logo: "" });
        setSelectedFile(null);
        setPreviewUrl("");
        setShowForm(false);
        fetchBrands();
      } else {
        const errorData = await res.json().catch(() => ({}));
        toast.error(`Failed to create brand: ${errorData.message || 'Unknown error'}`);
      }
    } catch (error) {
      toast.error("Failed to create brand");
    }
  };

  const startEdit = (brand: Brand) => {
    setEditingBrand(brand);
    setEditForm({
      name: brand.name,
      logo: brand.logo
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
          slug: generateSlug(editForm.name)
        })
      });

      if (res.ok) {
        toast.success("Brand updated successfully");
        cancelEdit();
        fetchBrands();
      } else {
        toast.error("Failed to update brand");
      }
    } catch (error) {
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
    } catch (error) {
      toast.error("Failed to delete brand");
    }
  };

  const generateSlug = (name: string) => {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  };

  if (loading) return <div className="p-4 sm:p-6">Loading...</div>;

  return (
    <div className="p-4 sm:p-6">
      <h1 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6">Brand Management</h1>

      <div className="flex flex-col sm:flex-row gap-3 mb-4 sm:mb-6">
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 w-full sm:w-auto"
        >
          {showForm ? "Cancel" : "Add Brand"}
        </button>
      </div>

      {showForm && (
        <div className="bg-white p-4 sm:p-6 rounded-lg shadow-md mb-4 sm:mb-6">
          <h2 className="text-lg font-semibold mb-4">Add New Brand</h2>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="sm:col-span-2 lg:col-span-1">
              <label className="block text-sm font-medium mb-1">Brand Name</label>
              <input
                type="text"
                value={newBrand.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setNewBrand({
                    ...newBrand,
                    name,
                    slug: generateSlug(name)
                  });
                }}
                className="w-full p-2 border rounded-md"
                placeholder="e.g., Apple"
                required
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-1">
              <label className="block text-sm font-medium mb-1">Slug</label>
              <input
                type="text"
                value={newBrand.slug}
                onChange={(e) => setNewBrand({ ...newBrand, slug: e.target.value })}
                className="w-full p-2 border rounded-md"
                placeholder="e.g., apple"
                required
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-1">
              <label className="block text-sm font-medium mb-1">Logo</label>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <label className="flex-1 cursor-pointer">
                    <div className="w-full p-3 border-2 border-dashed border-gray-300 rounded-md hover:border-blue-500 transition-colors flex items-center justify-center gap-2 bg-gray-50">
                      <Upload className="w-5 h-5 text-gray-400" />
                      <span className="text-sm text-gray-600">
                        {selectedFile ? selectedFile.name : "Choose logo"}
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
                      className="p-2 text-red-600 hover:bg-red-50 rounded-md"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  )}
                </div>
                {previewUrl && (
                  <div className="relative w-full h-32 bg-gray-100 rounded-md overflow-hidden flex items-center justify-center">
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

            <div className="sm:col-span-2 lg:col-span-3">
              <button
                type="submit"
                disabled={uploading}
                className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 w-full sm:w-auto disabled:bg-gray-400"
              >
                {uploading ? "Uploading..." : "Create Brand"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white p-4 sm:p-6 rounded-lg shadow-md">
        <h2 className="text-lg font-semibold mb-4">Brands ({brands.length})</h2>
        {brands.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No brands found. Add some brands above.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
            {brands.map((brand) => (
              <div key={brand._id} className="border rounded-lg p-4 hover:shadow-md transition">
                <div className="relative w-full h-32 bg-gray-200 rounded-md mb-3 overflow-hidden flex items-center justify-center">
                  {brand.logo ? (
                    <Image
                      src={brand.logo}
                      alt={brand.name}
                      fill
                      className="object-contain p-2"
                      unoptimized
                    />
                  ) : (
                    <span className="text-gray-500 text-sm">No Logo</span>
                  )}
                </div>
                {editingBrand?._id === brand._id ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      className="w-full p-2 border rounded text-sm"
                      placeholder="Brand name"
                    />
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <label className="flex-1 cursor-pointer">
                          <div className="w-full p-2 border-2 border-dashed border-gray-300 rounded text-sm hover:border-blue-500 transition-colors flex items-center justify-center gap-2 bg-gray-50">
                            <Upload className="w-4 h-4 text-gray-400" />
                            <span className="text-xs text-gray-600">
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
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                      {editPreviewUrl && (
                        <div className="relative w-full h-20 bg-gray-100 rounded overflow-hidden flex items-center justify-center">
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
                    <div className="flex flex-col sm:flex-row gap-2">
                      <button
                        onClick={saveEdit}
                        disabled={uploading}
                        className="bg-green-600 text-white px-3 py-2 rounded text-sm hover:bg-green-700 w-full sm:w-auto disabled:bg-gray-400"
                      >
                        {uploading ? "Saving..." : "Save"}
                      </button>
                      <button
                        onClick={cancelEdit}
                        className="bg-gray-500 text-white px-3 py-2 rounded text-sm hover:bg-gray-600 w-full sm:w-auto"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2">
                    <div className="flex-1">
                      <h3 className="font-medium text-sm sm:text-base">{brand.name}</h3>
                      <p className="text-xs sm:text-sm text-gray-500">{brand.slug}</p>
                    </div>
                    <div className="flex gap-2 sm:gap-1">
                      <button
                        onClick={() => startEdit(brand)}
                        className="text-blue-600 hover:text-blue-800 text-sm px-2 py-1 flex-1 sm:flex-none"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => deleteBrand(brand._id)}
                        className="text-red-600 hover:text-red-800 text-sm px-2 py-1 flex-1 sm:flex-none"
                      >
                        Delete
                      </button>
                    </div>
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
    <WithAuth requiredRoles={["seller"]}>
      <BrandsPage />
    </WithAuth>
  );
}
