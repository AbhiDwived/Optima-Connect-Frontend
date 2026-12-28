"use client";

import { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import WithAuth from "@/lib/utils/withAuth";
import Image from "next/image";
import { Edit, Trash2, Search, Filter, Plus, Upload, X } from "lucide-react";
import { uploadImageToS3 } from "@/lib/utils/s3Upload";

interface Category {
  _id: string;
  name: string;
  slug: string;
  bannerImage: string;
  image?: string;
  parentCategory?: string | null;
  sellerId?: string;
  sellerName?: string;
  createdBy?: string;
  creatorType?: 'admin' | 'seller';
}

const AdminCategoriesPage = () => {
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

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [sellerFilter, setSellerFilter] = useState("");
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editForm, setEditForm] = useState({ name: "", bannerImage: "" });
  const [showForm, setShowForm] = useState(false);
  const [newCategory, setNewCategory] = useState({ name: "", slug: "", bannerImage: "" });

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [uploading, setUploading] = useState(false);
  const [editSelectedFile, setEditSelectedFile] = useState<File | null>(null);
  const [editPreviewUrl, setEditPreviewUrl] = useState<string>("");

  const fetchCategories = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/category`);
      const data = await res.json();
      const raw: Category[] = Array.isArray(data.data) ? data.data : [];
      const byId = new Map(raw.map((c) => [String(c._id), c]));
      const mainOnly = raw.filter(
        (c) => !c.parentCategory || !byId.has(String(c.parentCategory))
      );
      setCategories(mainOnly);
    } catch (error) {

      setCategories([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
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
      const imageUrl = await uploadImageToS3(file, 'categories');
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
    if (!newCategory.name || !newCategory.slug) {
      toast.error("Name and slug are required");
      return;
    }

    let bannerImageUrl = newCategory.bannerImage;

    if (selectedFile) {
      const uploadedUrl = await uploadImage(selectedFile);
      if (!uploadedUrl) {
        toast.error("Failed to upload image. Please try again.");
        return;
      }
      bannerImageUrl = uploadedUrl;
    }

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/category`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          ...newCategory,
          bannerImage: bannerImageUrl
        })
      });
      if (res.ok) {
        toast.success("Category created successfully");
        setNewCategory({ name: "", slug: "", bannerImage: "" });
        setSelectedFile(null);
        setPreviewUrl("");
        setShowForm(false);
        fetchCategories();
      } else {
        toast.error("Failed to create category");
      }
    } catch (error) {
      toast.error("Failed to create category");
    }
  };

  const generateSlug = (name: string) => {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  };

  const deleteCategory = async (categoryId: string) => {
    if (!confirm("Are you sure you want to delete this category?")) return;

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/category/${categoryId}`, {
        method: "DELETE",
        credentials: "include",
        headers: getAuthHeaders(),
      });

      if (res.ok) {
        toast.success("Category deleted successfully");
        fetchCategories();
      } else {
        toast.error("Failed to delete category");
      }
    } catch (error) {
      toast.error("Failed to delete category");
    }
  };

  const startEdit = (category: Category) => {
    setEditingCategory(category);
    setEditForm({ name: category.name, bannerImage: category.bannerImage });
    setEditPreviewUrl(category.bannerImage);
    setEditSelectedFile(null);
  };

  const cancelEdit = () => {
    setEditingCategory(null);
    setEditForm({ name: "", bannerImage: "" });
    setEditSelectedFile(null);
    setEditPreviewUrl("");
  };

  const saveEdit = async () => {
    if (!editingCategory || !editForm.name) return;

    let bannerImageUrl = editForm.bannerImage;

    if (editSelectedFile) {
      const uploadedUrl = await uploadImage(editSelectedFile);
      if (!uploadedUrl) {
        toast.error("Failed to upload image. Please try again.");
        return;
      }
      bannerImageUrl = uploadedUrl;
    }

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/category/${editingCategory._id}`, {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          name: editForm.name,
          bannerImage: bannerImageUrl,
          slug: editForm.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
        })
      });
      if (res.ok) {
        toast.success("Category updated successfully");
        cancelEdit();
        fetchCategories();
      } else {
        toast.error("Failed to update category");
      }
    } catch (error) {
      toast.error("Failed to update category");
    }
  };

  const uniqueSellers = [...new Set(categories.map(c => c.sellerName).filter(Boolean))];

  const filteredCategories = categories.filter(category => {
    const matchesSearch = category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      category.slug.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSeller = !sellerFilter || category.sellerName === sellerFilter;
    return matchesSearch && matchesSeller;
  });

  if (loading) return <div className="p-4 sm:p-6">Loading...</div>;

  return (
    <div className="p-4 sm:p-6 w-full">
      <div className="flex justify-between items-start mb-4 sm:mb-6">
        <h1 className="text-xl sm:text-2xl font-bold">All Categories Management</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-gradient-to-r from-[#F6550C] to-orange-600 text-white px-4 py-2.5 rounded-lg flex items-center gap-2 hover:from-orange-600 hover:to-orange-700 transition-all duration-200 shadow-md hover:shadow-lg text-sm font-medium whitespace-nowrap"
        >
          <Plus size={16} />
          {showForm ? "Cancel" : "Add Category"}
        </button>
      </div>

      {showForm && (
        <div className="bg-white p-4 sm:p-6 rounded-lg shadow-md mb-4 sm:mb-6 w-full">
          <h2 className="text-lg font-semibold mb-4">Add New Category</h2>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Category Name</label>
              <input
                type="text"
                value={newCategory.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setNewCategory({
                    ...newCategory,
                    name,
                    slug: generateSlug(name)
                  });
                }}
                className="w-full p-2 border rounded-md"
                placeholder="e.g., Electronics"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Slug</label>
              <input
                type="text"
                value={newCategory.slug}
                onChange={(e) => setNewCategory({ ...newCategory, slug: e.target.value })}
                className="w-full p-2 border rounded-md"
                placeholder="e.g., electronics"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Banner Image</label>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <label className="flex-1 cursor-pointer">
                    <div className="w-full p-3 border-2 border-dashed border-gray-300 rounded-md hover:border-blue-500 transition-colors flex items-center justify-center gap-2 bg-gray-50">
                      <Upload className="w-5 h-5 text-gray-400" />
                      <span className="text-sm text-gray-600">
                        {selectedFile ? selectedFile.name : "Choose banner image"}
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
                  <div className="relative w-full h-32 bg-gray-100 rounded-md overflow-hidden">
                    <Image
                      src={previewUrl}
                      alt="Preview"
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  </div>
                )}
              </div>
            </div>
            <div className="sm:col-span-2 lg:col-span-3 xl:col-span-4">
              <button
                type="submit"
                className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700"
              >
                Create Category
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="mb-4 sm:mb-6 flex flex-col sm:flex-row gap-3 w-full">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search categories..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 pr-4 py-3 border rounded-lg w-full focus:ring-2 focus:ring-[#F6550C] focus:border-transparent"
          />
        </div>
        <div className="relative">
          <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
          <select
            value={sellerFilter}
            onChange={(e) => setSellerFilter(e.target.value)}
            className="pl-10 pr-8 py-3 border rounded-lg focus:ring-2 focus:ring-[#F6550C] focus:border-transparent appearance-none bg-white min-w-[200px]"
          >
            <option value="">All Sellers</option>
            {uniqueSellers.map(seller => (
              <option key={seller} value={seller}>{seller}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white p-4 sm:p-6 rounded-lg shadow-md w-full">
        <h2 className="text-lg font-semibold mb-4">All Main Categories ({filteredCategories.length})</h2>
        {filteredCategories.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No categories found.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
            {filteredCategories.map((category) => {
              const imgSrc = category.bannerImage || category.image;
              return (
              <div key={category._id} className="border rounded-lg p-4 hover:shadow-md transition">
                <div className="relative w-full h-32 bg-gray-100 rounded-md mb-3 overflow-hidden">
                  {imgSrc && (
                    <Image
                      src={imgSrc}
                      alt={category.name}
                      fill
                      className="object-contain p-1"
                      unoptimized
                    />
                  )}
                </div>
                {editingCategory?._id === category._id ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      className="w-full p-2 border rounded text-sm"
                      placeholder="Category name"
                    />
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <label className="flex-1 cursor-pointer">
                          <div className="w-full p-2 border-2 border-dashed border-gray-300 rounded text-sm hover:border-blue-500 transition-colors flex items-center justify-center gap-2 bg-gray-50">
                            <Upload className="w-4 h-4 text-gray-400" />
                            <span className="text-xs text-gray-600">
                              {editSelectedFile ? editSelectedFile.name : "Change image"}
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
                              setEditPreviewUrl(editForm.bannerImage);
                            }}
                            className="p-1 text-red-600 hover:bg-red-50 rounded"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                      {editPreviewUrl && (
                        <div className="relative w-full h-20 bg-gray-100 rounded overflow-hidden">
                          <Image
                            src={editPreviewUrl}
                            alt="Preview"
                            fill
                            className="object-cover"
                            unoptimized
                          />
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={saveEdit}
                        className="bg-green-600 text-white px-3 py-2 rounded text-sm hover:bg-green-700 flex-1"
                      >
                        Save
                      </button>
                      <button
                        onClick={cancelEdit}
                        className="bg-gray-500 text-white px-3 py-2 rounded text-sm hover:bg-gray-600 flex-1"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <div>
                      <h3 className="font-medium text-sm sm:text-base">{category.name}</h3>
                      <p className="text-xs sm:text-sm text-gray-500">{category.slug}</p>
                      {category.sellerName && (
                        <p className="text-xs text-blue-600">By: {category.sellerName}</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => startEdit(category)}
                        className="text-blue-600 hover:text-blue-800 text-sm px-2 py-1 border border-blue-200 rounded hover:bg-blue-50 transition-colors flex items-center gap-1 flex-1 justify-center"
                      >
                        <Edit size={14} />
                        Edit
                      </button>
                      <button
                        onClick={() => deleteCategory(category._id)}
                        className="text-red-600 hover:text-red-800 text-sm px-2 py-1 border border-red-200 rounded hover:bg-red-50 transition-colors flex items-center gap-1 flex-1 justify-center"
                      >
                        <Trash2 size={14} />
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["admin"]}>
      <AdminCategoriesPage />
    </WithAuth>
  );
}