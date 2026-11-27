"use client";

import { useState, useEffect, useMemo } from "react";
import dynamic from "next/dynamic";
import { useSelector } from "react-redux";
import { toast } from "react-hot-toast";
import Image from "next/image";
import Link from "next/link";
import { RootState } from "@/app/lib/redux/store";
import { uploadImageToS3 } from "@/lib/utils/s3Upload";
import {
  Plus,
  Edit,
  Trash2,
  Search,
  Filter,
  Upload,
  X,
  Eye,
  FileText,
  CheckCircle2,
  BarChart3,
  PenLine,
  Download,
} from "lucide-react";

const BlogEditor = dynamic(() => import("./BlogEditor"), {
  ssr: false,
  loading: () => (
    <div className="border rounded-md p-4 text-sm text-gray-400 h-[420px] flex items-center justify-center">
      Loading editor...
    </div>
  ),
});

interface BlogPost {
  _id: string;
  title: string;
  slug: string;
  category: string;
  author: string;
  status: "draft" | "published";
  excerpt?: string;
  content: string;
  featuredImage?: string;
  tags: string[];
  views: number;
  createdAt: string;
  updatedAt: string;
}

const emptyForm = {
  title: "",
  slug: "",
  category: "",
  author: "",
  status: "draft" as "draft" | "published",
  excerpt: "",
  content: "",
  featuredImage: "",
};

const generateSlug = (value: string) =>
  value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export const AdminBlogPage = () => {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const token = useSelector((state: RootState) => state.auth.token);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || '/api';

  const getAuthHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = {};
    if (token && token !== 'cookie-session') {
      headers['Authorization'] = `Bearer ${token}`;
    }
    const csrf = document.cookie
      .split('; ')
      .find((part) => part.startsWith('ig_csrf='))
      ?.split('=')
      .slice(1)
      .join('=');
    if (csrf) {
      headers['X-CSRF-Token'] = decodeURIComponent(csrf);
    }
    return headers;
  };

  const fetchPosts = async () => {
    try {
      const res = await fetch(`${apiUrl}/blog`, {
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      setPosts(Array.isArray(data.data) ? data.data : []);
    } catch (error) {
      toast.error("Failed to fetch blog posts");
      setPosts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchPosts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const categories = useMemo(
    () => [...new Set(posts.map((p) => p.category).filter(Boolean))],
    [posts]
  );

  const stats = useMemo(() => {
    const published = posts.filter((p) => p.status === "published").length;
    const drafts = posts.length - published;
    const totalViews = posts.reduce((sum, p) => sum + (p.views || 0), 0);
    return { total: posts.length, published, drafts, totalViews };
  }, [posts]);

  const filteredPosts = posts.filter((post) => {
    const matchesSearch =
      post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      post.slug.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = !statusFilter || post.status === statusFilter;
    const matchesCategory = !categoryFilter || post.category === categoryFilter;
    return matchesSearch && matchesStatus && matchesCategory;
  });

  // Export state
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportFields, setExportFields] = useState<Record<string, boolean>>({
    title: true,
    slug: true,
    category: true,
    author: true,
    status: true,
    excerpt: true,
    tags: true,
    views: true,
    createdAt: true,
    updatedAt: true,
  });

  const EXPORT_FIELD_LABELS: Record<string, string> = {
    title: "Title",
    slug: "Slug",
    category: "Category",
    author: "Author",
    status: "Status",
    excerpt: "Excerpt",
    tags: "Tags",
    views: "Views",
    createdAt: "Created Date",
    updatedAt: "Updated Date",
  };

  const handleExport = async () => {
    const selectedFields = Object.keys(exportFields).filter((k) => exportFields[k]);
    if (selectedFields.length === 0) {
      toast.error("Please select at least one field to export.");
      return;
    }
    const ExcelJS = (await import("exceljs")).default;
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Blog Posts");

    sheet.addRow(selectedFields.map((f) => EXPORT_FIELD_LABELS[f]));
    const headerRow = sheet.getRow(1);
    headerRow.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF6550C" } };
      cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
      cell.border = {
        bottom: { style: "thin", color: { argb: "FFD1D5DB" } },
        right: { style: "thin", color: { argb: "FFD1D5DB" } },
      };
    });
    headerRow.height = 24;

    filteredPosts.forEach((post) => {
      const row = selectedFields.map((field) => {
        if (field === "tags") return (post.tags || []).join(", ");
        return (post as any)[field] ?? "";
      });
      const dataRow = sheet.addRow(row);
      dataRow.eachCell((cell) => {
        cell.alignment = { vertical: "top", wrapText: true };
        cell.border = {
          bottom: { style: "thin", color: { argb: "FFF3F4F6" } },
          right: { style: "thin", color: { argb: "FFF3F4F6" } },
        };
      });
    });

    const widths: Record<string, number> = {
      title: 50, slug: 40, category: 20, author: 20,
      status: 15, excerpt: 60, tags: 40, views: 12,
      createdAt: 22, updatedAt: 22,
    };
    sheet.columns.forEach((col, i) => {
      col.width = widths[selectedFields[i]] || 25;
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `blog-posts-${new Date().toISOString().slice(0, 10)}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredPosts.length} blog posts to Excel`);
    setShowExportModal(false);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const resetForm = () => {
    setShowModal(false);
    setEditingPost(null);
    setForm(emptyForm);
    setTags([]);
    setTagInput("");
    setSlugTouched(false);
    setSelectedFile(null);
    setPreviewUrl("");
  };

  const openCreateModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (post: BlogPost) => {
    setEditingPost(post);
    setForm({
      title: post.title,
      slug: post.slug,
      category: post.category,
      author: post.author,
      status: post.status,
      excerpt: post.excerpt || "",
      content: post.content,
      featuredImage: post.featuredImage || "",
    });
    setTags(post.tags || []);
    setTagInput("");
    setSlugTouched(true);
    setSelectedFile(null);
    setPreviewUrl(post.featuredImage || "");
    setShowModal(true);
  };

  const addTag = (inputOverride?: string) => {
    const raw = (typeof inputOverride === "string" ? inputOverride : tagInput).trim();
    if (!raw) return;

    const newTags = raw
      .split(/[,;\n|]/)
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    if (newTags.length > 0) {
      setTags((prev) => {
        const existing = new Set(prev);
        newTags.forEach((t) => existing.add(t));
        return Array.from(existing);
      });
      setTagInput("");
    }
  };

  const removeTag = (tag: string) => {
    setTags(tags.filter((t) => t !== tag));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.category || !form.author || !form.content) {
      toast.error("Title, category, author and content are required");
      return;
    }

    let featuredImageUrl = form.featuredImage;
    if (selectedFile) {
      setUploading(true);
      try {
        featuredImageUrl = await uploadImageToS3(selectedFile, "blog");
      } catch (error: any) {
        toast.error(error.message || "Failed to upload image");
        setUploading(false);
        return;
      }
      setUploading(false);
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        slug: form.slug ? generateSlug(form.slug) : undefined,
        featuredImage: featuredImageUrl || undefined,
        tags,
      };

      const url = editingPost ? `${apiUrl}/blog/${editingPost._id}` : `${apiUrl}/blog`;
      const method = editingPost ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (res.ok && data.success !== false) {
        toast.success(`Blog post ${editingPost ? "updated" : "created"} successfully`);
        resetForm();
        fetchPosts();
      } else {
        toast.error(data.message || "Failed to save blog post");
      }
    } catch (error) {
      toast.error("Failed to save blog post");
    } finally {
      setSubmitting(false);
    }
  };

  const deletePost = async (id: string) => {
    if (!confirm("Are you sure you want to delete this blog post?")) return;
    try {
      const res = await fetch(`${apiUrl}/blog/${id}`, {
        method: "DELETE",
        credentials: "include",
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        toast.success("Blog post deleted successfully");
        fetchPosts();
      } else {
        toast.error("Failed to delete blog post");
      }
    } catch (error) {
      toast.error("Failed to delete blog post");
    }
  };

  if (loading) return <div className="p-4 sm:p-6">Loading...</div>;

  return (
    <div className="p-4 sm:p-6 w-full">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800">Blog Management</h1>
          <p className="text-sm text-gray-500 mt-1">Create and manage blog posts for your storefront</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowExportModal(true)}
            className="bg-white hover:bg-green-50 border border-green-300 text-green-700 px-4 py-2.5 rounded-lg flex items-center gap-2 transition-all duration-200 shadow-sm text-sm font-medium whitespace-nowrap"
          >
            <Download size={16} />
            Export
          </button>
          <button
            onClick={openCreateModal}
            className="bg-gradient-to-r from-[#F6550C] to-orange-600 text-white px-4 py-2.5 rounded-lg flex items-center gap-2 hover:from-orange-600 hover:to-orange-700 transition-all duration-200 shadow-md hover:shadow-lg text-sm font-medium whitespace-nowrap"
          >
            <Plus size={16} />
            New Post
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 sm:p-5 rounded-xl shadow-md border border-gray-100 flex items-center gap-3">
          <span className="p-2.5 rounded-lg bg-orange-50 text-[#F6550C]">
            <FileText size={20} />
          </span>
          <div>
            <p className="text-xl font-bold text-gray-800">{stats.total}</p>
            <p className="text-xs text-gray-500">Total Posts</p>
          </div>
        </div>
        <div className="bg-white p-4 sm:p-5 rounded-xl shadow-md border border-gray-100 flex items-center gap-3">
          <span className="p-2.5 rounded-lg bg-green-50 text-green-600">
            <CheckCircle2 size={20} />
          </span>
          <div>
            <p className="text-xl font-bold text-gray-800">{stats.published}</p>
            <p className="text-xs text-gray-500">Published</p>
          </div>
        </div>
        <div className="bg-white p-4 sm:p-5 rounded-xl shadow-md border border-gray-100 flex items-center gap-3">
          <span className="p-2.5 rounded-lg bg-yellow-50 text-yellow-600">
            <PenLine size={20} />
          </span>
          <div>
            <p className="text-xl font-bold text-gray-800">{stats.drafts}</p>
            <p className="text-xs text-gray-500">Drafts</p>
          </div>
        </div>
        <div className="bg-white p-4 sm:p-5 rounded-xl shadow-md border border-gray-100 flex items-center gap-3">
          <span className="p-2.5 rounded-lg bg-blue-50 text-blue-600">
            <BarChart3 size={20} />
          </span>
          <div>
            <p className="text-xl font-bold text-gray-800">{stats.totalViews}</p>
            <p className="text-xs text-gray-500">Total Views</p>
          </div>
        </div>
      </div>

      <div className="mb-6 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search posts..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 pr-4 py-3 border rounded-lg w-full focus:ring-2 focus:ring-[#F6550C] focus:border-transparent"
          />
        </div>
        <div className="relative">
          <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="pl-10 pr-8 py-3 border rounded-lg focus:ring-2 focus:ring-[#F6550C] focus:border-transparent appearance-none bg-white min-w-[160px]"
          >
            <option value="">All Status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>
        <div className="relative">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="pl-4 pr-8 py-3 border rounded-lg focus:ring-2 focus:ring-[#F6550C] focus:border-transparent appearance-none bg-white min-w-[160px]"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="p-4 sm:p-5 border-b">
          <h2 className="text-lg font-semibold text-gray-800">Blog Posts ({filteredPosts.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full table-auto">
            <thead>
              <tr className="bg-gray-50">
                <th className="py-3 px-4 text-left text-sm font-semibold text-gray-600">Title</th>
                <th className="py-3 px-4 text-left text-sm font-semibold text-gray-600">Category</th>
                <th className="py-3 px-4 text-left text-sm font-semibold text-gray-600">Author</th>
                <th className="py-3 px-4 text-left text-sm font-semibold text-gray-600">Status</th>
                <th className="py-3 px-4 text-left text-sm font-semibold text-gray-600">Views</th>
                <th className="py-3 px-4 text-right text-sm font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPosts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 px-4 text-center text-gray-500">
                    No blog posts found.
                  </td>
                </tr>
              ) : (
                filteredPosts.map((post) => (
                  <tr key={post._id} className="border-t hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm text-gray-800 max-w-xs">
                      <div className="flex items-center gap-3">
                        <div className="relative w-12 h-12 rounded-md overflow-hidden bg-gray-100 border shrink-0">
                          {post.featuredImage && (
                            <Image src={post.featuredImage} alt={post.title} fill className="object-cover" unoptimized />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium truncate">{post.title}</p>
                          <p className="text-xs text-gray-500 truncate">/{post.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm">
                      <span className="px-2.5 py-1 rounded-full bg-orange-50 text-[#F6550C] text-xs font-medium whitespace-nowrap">
                        {post.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-700 whitespace-nowrap">{post.author}</td>
                    <td className="py-3 px-4 text-sm">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                          post.status === "published" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {post.status === "published" ? "Published" : "Draft"}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-700">{post.views ?? 0}</td>
                    <td className="py-3 px-4 text-sm">
                      <div className="flex justify-end gap-2">
                        {post.status === "published" && (
                          <Link
                            href={`/blog/${post.slug}`}
                            target="_blank"
                            className="text-gray-500 hover:text-gray-700 p-1.5 rounded-md border hover:bg-gray-100"
                            title="View"
                          >
                            <Eye size={15} />
                          </Link>
                        )}
                        <button
                          onClick={() => openEditModal(post)}
                          className="text-blue-600 hover:text-blue-800 p-1.5 rounded-md border border-blue-200 hover:bg-blue-50"
                          title="Edit"
                        >
                          <Edit size={15} />
                        </button>
                        <button
                          onClick={() => deletePost(post._id)}
                          className="text-red-600 hover:text-red-800 p-1.5 rounded-md border border-red-200 hover:bg-red-50"
                          title="Delete"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Export Modal */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 border border-gray-200 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-green-50 text-green-700 rounded-xl">
                <Download size={22} />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900">Export to Excel</h3>
                <p className="text-xs text-gray-500">
                  {filteredPosts.length} row{filteredPosts.length !== 1 ? "s" : ""} will be exported
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                <span className="text-xs font-bold text-gray-700">Columns</span>
                <div className="flex gap-3">
                  <button
                    onClick={() => setExportFields(Object.fromEntries(Object.keys(exportFields).map((k) => [k, true])))}
                    className="text-xs text-[#F6550C] font-semibold hover:underline"
                  >
                    All
                  </button>
                  <button
                    onClick={() => setExportFields(Object.fromEntries(Object.keys(exportFields).map((k) => [k, false])))}
                    className="text-xs text-gray-500 font-semibold hover:underline"
                  >
                    None
                  </button>
                </div>
              </div>

              {Object.keys(EXPORT_FIELD_LABELS).map((field) => (
                <label
                  key={field}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 cursor-pointer transition group"
                >
                  <input
                    type="checkbox"
                    checked={exportFields[field] ?? false}
                    onChange={(e) => setExportFields((prev) => ({ ...prev, [field]: e.target.checked }))}
                    className="w-4 h-4 accent-[#F6550C] cursor-pointer"
                  />
                  <span className="text-xs font-medium text-gray-700 group-hover:text-gray-900">
                    {EXPORT_FIELD_LABELS[field]}
                  </span>
                </label>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setShowExportModal(false)}
                className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExport}
                className="px-5 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold shadow-xs transition inline-flex items-center gap-2"
              >
                <Download size={14} />
                Export Excel
              </button>
            </div>
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg w-full max-h-[90vh] overflow-y-auto" style={{ maxWidth: "800px" }}>
            <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b sticky top-0 bg-white z-10">
              <h2 className="text-lg font-semibold text-gray-800">
                {editingPost ? "Edit Blog Post" : "Create New Blog Post"}
              </h2>
              <button onClick={resetForm} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => {
                    const title = e.target.value;
                    setForm((f) => ({
                      ...f,
                      title,
                      slug: slugTouched ? f.slug : generateSlug(title),
                    }));
                  }}
                  className="w-full p-2.5 border rounded-md focus:ring-2 focus:ring-[#F6550C] focus:border-transparent"
                  placeholder="Enter blog post title"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Slug</label>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setForm((f) => ({ ...f, slug: e.target.value }));
                    }}
                    className="w-full p-2.5 border rounded-md focus:ring-2 focus:ring-[#F6550C] focus:border-transparent"
                    placeholder="auto-generated-from-title"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Category <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    list="blog-categories"
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    className="w-full p-2.5 border rounded-md focus:ring-2 focus:ring-[#F6550C] focus:border-transparent"
                    placeholder="e.g., Travel Guide"
                    required
                  />
                  <datalist id="blog-categories">
                    {categories.map((cat) => (
                      <option key={cat} value={cat} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Author <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.author}
                    onChange={(e) => setForm((f) => ({ ...f, author: e.target.value }))}
                    className="w-full p-2.5 border rounded-md focus:ring-2 focus:ring-[#F6550C] focus:border-transparent"
                    placeholder="Author name"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as "draft" | "published" }))}
                    className="w-full p-2.5 border rounded-md focus:ring-2 focus:ring-[#F6550C] focus:border-transparent bg-white"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Featured Image</label>
                <div className="flex items-center gap-2">
                  <label className="flex-1 cursor-pointer">
                    <div className="w-full p-3 border-2 border-dashed border-gray-300 rounded-md hover:border-[#F6550C] transition-colors flex items-center justify-center gap-2 bg-gray-50">
                      <Upload className="w-5 h-5 text-gray-400" />
                      <span className="text-sm text-gray-600">
                        {selectedFile ? selectedFile.name : "Choose featured image"}
                      </span>
                    </div>
                    <input type="file" accept="image/*" onChange={handleFileSelect} className="hidden" />
                  </label>
                  {selectedFile && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        setPreviewUrl(form.featuredImage);
                      }}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-md"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  )}
                </div>
                {previewUrl && (
                  <div className="relative w-full h-40 bg-gray-100 rounded-md overflow-hidden mt-2">
                    <Image src={previewUrl} alt="Preview" fill className="object-cover" unoptimized />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Excerpt</label>
                <textarea
                  value={form.excerpt}
                  onChange={(e) => setForm((f) => ({ ...f, excerpt: e.target.value }))}
                  rows={2}
                  className="w-full p-2.5 border rounded-md focus:ring-2 focus:ring-[#F6550C] focus:border-transparent resize-y"
                  placeholder="Brief description of the post"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Content <span className="text-red-500">*</span>
                </label>
                <BlogEditor
                  value={form.content}
                  onChange={(content) => setForm((f) => ({ ...f, content }))}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tags <span className="text-xs text-gray-400 font-normal">(Paste multiple comma-separated tags or press Enter)</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val.includes(",") || val.includes(";") || val.includes("\n") || val.includes("|")) {
                        addTag(val);
                      } else {
                        setTagInput(val);
                      }
                    }}
                    onPaste={(e) => {
                      const pasted = e.clipboardData.getData("text");
                      if (pasted && (pasted.includes(",") || pasted.includes(";") || pasted.includes("\n") || pasted.includes("|"))) {
                        e.preventDefault();
                        addTag(pasted);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === ",") {
                        e.preventDefault();
                        addTag();
                      }
                    }}
                    className="flex-1 p-2.5 border rounded-md focus:ring-2 focus:ring-[#F6550C] focus:border-transparent text-sm"
                    placeholder="Type or paste tags (e.g. tools, drill machine, power tools)"
                  />
                  <button
                    type="button"
                    onClick={() => addTag()}
                    className="px-5 py-2 bg-[#0A3D62] text-white rounded-md hover:bg-[#072d4a] text-sm font-medium transition-colors cursor-pointer shrink-0"
                  >
                    Add
                  </button>
                </div>
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="flex items-center gap-1 px-3 py-1 bg-orange-50 text-[#F6550C] rounded-full text-xs font-medium"
                      >
                        {tag}
                        <button type="button" onClick={() => removeTag(tag)}>
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-5 py-2.5 rounded-lg border text-gray-700 text-sm font-medium hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading || submitting}
                  className="px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#F6550C] to-orange-600 text-white text-sm font-medium hover:from-orange-600 hover:to-orange-700 disabled:opacity-50 shadow-md"
                >
                  {uploading ? "Uploading..." : submitting ? "Saving..." : editingPost ? "Update Post" : "Create Post"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
