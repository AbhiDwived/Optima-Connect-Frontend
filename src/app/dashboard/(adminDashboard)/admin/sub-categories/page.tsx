"use client";

import { useState, useEffect, useMemo } from "react";
import { toast } from "react-hot-toast";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import WithAuth from "@/lib/utils/withAuth";
import Image from "next/image";
import { Edit, Trash2, Search, Filter, Plus, Upload, X } from "lucide-react";
import { uploadImageToS3 } from "@/lib/utils/s3Upload";

interface CategoryItem {
  _id: string;
  name: string;
  slug: string;
  bannerImage?: string;
  image?: string;
  parentCategory?: string | null;
}

const AdminSubCategoriesPage = () => {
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
        ?.split("=")
        .slice(1)
        .join("=");
      if (csrf) {
        headers["X-CSRF-Token"] = decodeURIComponent(csrf);
      }
    }
    return headers;
  };

  const [allCategories, setAllCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [parentFilter, setParentFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [newSub, setNewSub] = useState({ name: "", slug: "", parentCategory: "", bannerImage: "" });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [uploading, setUploading] = useState(false);

  const [editingSub, setEditingSub] = useState<CategoryItem | null>(null);
  const [editForm, setEditForm] = useState({ name: "", parentCategory: "", bannerImage: "" });
  const [editSelectedFile, setEditSelectedFile] = useState<File | null>(null);
  const [editPreviewUrl, setEditPreviewUrl] = useState("");

  const fetchCategories = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/category`);
      const data = await res.json();
      setAllCategories(Array.isArray(data.data) ? data.data : []);
    } catch {
      setAllCategories([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const generateSlug = (name: string) =>
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

  const { mainCategories, subCategories, mainById } = useMemo(() => {
    const byId = new Map(allCategories.map((c) => [String(c._id), c]));
    const mains = allCategories
      .filter((c) => !c.parentCategory || !byId.has(String(c.parentCategory)))
      .sort((a, b) => a.name.localeCompare(b.name));
    const subs = allCategories
      .filter((c) => c.parentCategory && byId.has(String(c.parentCategory)))
      .sort((a, b) => a.name.localeCompare(b.name));
    return { mainCategories: mains, subCategories: subs, mainById: byId };
  }, [allCategories]);

  const filteredSubs = useMemo(() => {
    return subCategories.filter((sub) => {
      const q = searchTerm.trim().toLowerCase();
      const parentName = mainById.get(String(sub.parentCategory || ""))?.name || "";
      const matchesSearch =
        !q ||
        sub.name.toLowerCase().includes(q) ||
        sub.slug.toLowerCase().includes(q) ||
        parentName.toLowerCase().includes(q);
      const matchesParent = !parentFilter || String(sub.parentCategory) === parentFilter;
      return matchesSearch && matchesParent;
    });
  }, [subCategories, searchTerm, parentFilter, mainById]);

  const uploadImage = async (file: File): Promise<string> => {
    const effectiveToken = token && token !== "cookie-session" ? token : undefined;
    return await uploadImageToS3(file, "category", effectiveToken);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSub.name.trim() || !newSub.parentCategory) {
      toast.error("Please select a parent category and enter a sub-category name");
      return;
    }
    setUploading(true);
    try {
      let bannerImage = newSub.bannerImage;
      if (selectedFile) {
        bannerImage = await uploadImage(selectedFile);
      }
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/category`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          name: newSub.name.trim(),
          slug: newSub.slug || generateSlug(newSub.name.trim()),
          parentCategory: newSub.parentCategory,
          ...(bannerImage ? { bannerImage, image: bannerImage } : {}),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success("Sub-category created");
        setShowForm(false);
        setNewSub({ name: "", slug: "", parentCategory: "", bannerImage: "" });
        setSelectedFile(null);
        setPreviewUrl("");
        fetchCategories();
      } else {
        toast.error(data.message || "Failed to create sub-category");
      }
    } catch {
      toast.error("Error creating sub-category");
    } finally {
      setUploading(false);
    }
  };

  const handleUpdate = async () => {
    if (!editingSub) return;
    setUploading(true);
    try {
      let bannerImage = editForm.bannerImage;
      if (editSelectedFile) {
        bannerImage = await uploadImage(editSelectedFile);
      }
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/category/${editingSub._id}`, {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          name: editForm.name.trim(),
          parentCategory: editForm.parentCategory || null,
          ...(bannerImage ? { bannerImage, image: bannerImage } : {}),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success("Sub-category updated");
        setEditingSub(null);
        setEditSelectedFile(null);
        setEditPreviewUrl("");
        fetchCategories();
      } else {
        toast.error(data.message || "Failed to update sub-category");
      }
    } catch {
      toast.error("Error updating sub-category");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this sub-category?")) return;
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/category/${id}`, {
        method: "DELETE",
        credentials: "include",
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        toast.success("Sub-category deleted");
        fetchCategories();
      } else {
        toast.error("Failed to delete sub-category");
      }
    } catch {
      toast.error("Error deleting sub-category");
    }
  };

  if (loading) return <div className="p-6">Loading sub-categories...</div>;

  return (
    <div className="p-4 sm:p-6 w-full">
      <div className="flex justify-between items-start mb-4 sm:mb-6">
        <h1 className="text-xl sm:text-2xl font-bold">All Sub-Categories Management</h1>
        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="bg-gradient-to-r from-[#F6550C] to-orange-600 text-white px-4 py-2.5 rounded-lg flex items-center gap-2 hover:from-orange-600 hover:to-orange-700 transition-all duration-200 shadow-md hover:shadow-lg text-sm font-medium whitespace-nowrap cursor-pointer"
        >
          <Plus size={16} />
          {showForm ? "Cancel" : "Add Sub-Category"}
        </button>
      </div>

      {showForm && (
        <div className="bg-white p-4 sm:p-6 rounded-lg shadow-md mb-4 sm:mb-6 w-full">
          <h2 className="text-lg font-semibold mb-4">Add New Sub-Category</h2>
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Parent Category</label>
              <select
                value={newSub.parentCategory}
                onChange={(e) => setNewSub({ ...newSub, parentCategory: e.target.value })}
                className="w-full p-2 border rounded-md"
                required
              >
                <option value="">Select Main Category</option>
                {mainCategories.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Sub-Category Name</label>
              <input
                type="text"
                value={newSub.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setNewSub({ ...newSub, name, slug: generateSlug(name) });
                }}
                className="w-full p-2 border rounded-md"
                placeholder="e.g., Impact Wrenches"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Slug</label>
              <input
                type="text"
                value={newSub.slug}
                onChange={(e) => setNewSub({ ...newSub, slug: e.target.value })}
                className="w-full p-2 border rounded-md"
                placeholder="e.g., impact-wrenches"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Banner Image</label>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <label className="flex-1 cursor-pointer">
                    <div className="w-full p-2.5 border-2 border-dashed border-gray-300 rounded-md hover:border-blue-500 transition-colors flex items-center justify-center gap-2 bg-gray-50">
                      <Upload className="w-5 h-5 text-gray-400" />
                      <span className="text-sm text-gray-600 truncate">
                        {selectedFile ? selectedFile.name : "Choose image"}
                      </span>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          setSelectedFile(f);
                          setPreviewUrl(URL.createObjectURL(f));
                        }
                      }}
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
                  <div className="relative w-full h-28 bg-gray-100 rounded-md overflow-hidden">
                    <Image src={previewUrl} alt="Preview" fill className="object-contain p-1" unoptimized />
                  </div>
                )}
              </div>
            </div>
            <div className="sm:col-span-2 lg:col-span-3 xl:col-span-4">
              <button
                type="submit"
                disabled={uploading}
                className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {uploading ? "Saving..." : "Create Sub-Category"}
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
            placeholder="Search sub-categories..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 pr-4 py-3 border rounded-lg w-full focus:ring-2 focus:ring-[#F6550C] focus:border-transparent"
          />
        </div>
        <div className="relative">
          <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
          <select
            value={parentFilter}
            onChange={(e) => setParentFilter(e.target.value)}
            className="pl-10 pr-8 py-3 border rounded-lg focus:ring-2 focus:ring-[#F6550C] focus:border-transparent appearance-none bg-white min-w-[220px]"
          >
            <option value="">All Parent Categories ({mainCategories.length})</option>
            {mainCategories.map((m) => (
              <option key={m._id} value={m._id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white p-4 sm:p-6 rounded-lg shadow-md w-full">
        <h2 className="text-lg font-semibold mb-4">All Sub-Categories ({filteredSubs.length})</h2>
        {filteredSubs.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No sub-categories found.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
            {filteredSubs.map((sub) => {
              const parent = mainById.get(String(sub.parentCategory || ""));
              const imgUrl = sub.bannerImage || sub.image;
              return (
                <div key={sub._id} className="border rounded-lg p-4 hover:shadow-md transition flex flex-col">
                  <div className="relative w-full h-32 bg-gray-100 rounded-md mb-3 overflow-hidden">
                    {imgUrl && imgUrl.startsWith("http") && (
                      <Image
                        src={imgUrl}
                        alt={sub.name}
                        fill
                        className="object-contain p-1"
                        unoptimized
                      />
                    )}
                  </div>
                  {editingSub?._id === sub._id ? (
                    <div className="space-y-2">
                      <select
                        value={editForm.parentCategory}
                        onChange={(e) => setEditForm({ ...editForm, parentCategory: e.target.value })}
                        className="w-full p-2 border rounded text-xs"
                      >
                        <option value="">Select Main Category</option>
                        {mainCategories.map((m) => (
                          <option key={m._id} value={m._id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        className="w-full p-2 border rounded text-sm"
                        placeholder="Sub-category name"
                      />
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            setEditSelectedFile(f);
                            setEditPreviewUrl(URL.createObjectURL(f));
                          }
                        }}
                        className="w-full text-xs"
                      />
                      {editPreviewUrl && (
                        <div className="relative w-full h-20 bg-gray-100 rounded overflow-hidden">
                          <Image src={editPreviewUrl} alt="Preview" fill className="object-contain p-1" unoptimized />
                        </div>
                      )}
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={handleUpdate}
                          disabled={uploading}
                          className="flex-1 bg-green-600 text-white py-1.5 rounded text-xs font-medium hover:bg-green-700"
                        >
                          {uploading ? "Saving..." : "Save"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSub(null);
                            setEditSelectedFile(null);
                            setEditPreviewUrl("");
                          }}
                          className="flex-1 bg-gray-200 text-gray-700 py-1.5 rounded text-xs font-medium hover:bg-gray-300"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <h3 className="font-semibold text-gray-900 truncate" title={sub.name}>
                        {sub.name}
                      </h3>
                      <p className="text-xs text-gray-500 truncate mb-1">{sub.slug}</p>
                      <span className="inline-block w-fit px-2 py-0.5 rounded-full text-[11px] font-medium bg-orange-50 text-orange-700 border border-orange-200 mb-3 truncate max-w-full">
                        {parent?.name || "—"}
                      </span>
                      <div className="flex gap-2 mt-auto">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSub(sub);
                            setEditForm({
                              name: sub.name,
                              parentCategory: String(sub.parentCategory || ""),
                              bannerImage: sub.bannerImage || sub.image || "",
                            });
                            setEditPreviewUrl(sub.bannerImage || sub.image || "");
                          }}
                          className="flex-1 bg-blue-50 text-blue-600 py-1.5 rounded text-xs font-medium hover:bg-blue-100 flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Edit size={13} /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(sub._id)}
                          className="flex-1 bg-red-50 text-red-600 py-1.5 rounded text-xs font-medium hover:bg-red-100 flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Trash2 size={13} /> Delete
                        </button>
                      </div>
                    </>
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
      <AdminSubCategoriesPage />
    </WithAuth>
  );
}
