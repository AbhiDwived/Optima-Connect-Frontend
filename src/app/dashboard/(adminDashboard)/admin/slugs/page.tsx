"use client";

import { useState, useEffect } from "react";
import { Plus, Edit, Trash2, Search } from "lucide-react";
import axios from "axios";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";

interface Slug {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  innerSlugs?: string[];
  status: boolean;
  createdAt: string;
}

export default function SlugsPage() {
  const [slugs, setSlugs] = useState<Slug[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingSlug, setEditingSlug] = useState<Slug | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [formData, setFormData] = useState({
    slug: "",
    description: "",
    innerSlugs: [] as string[],
    status: true,
  });

  const user = useSelector((state: RootState) => state.auth.user);
  const token = useSelector((state: RootState) => state.auth.token);

  useEffect(() => {
    fetchSlugs();
  }, []);

  const fetchSlugs = async () => {
    try {
      const response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/slug`);

      setSlugs(response.data.result === "Done" ? response.data.data : []);
    } catch (error) {

    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const config = {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      };
      
      if (editingSlug) {

        await axios.patch(`${process.env.NEXT_PUBLIC_API_URL}/slug/${editingSlug._id}`, {
          name: formData.slug,
          description: formData.description,
          innerSlugs: formData.innerSlugs,
          status: formData.status
        }, config);
      } else {

        await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/slug`, {
          name: formData.slug,
          description: formData.description,
          innerSlugs: formData.innerSlugs,
          status: formData.status
        }, config);
      }
      
      fetchSlugs();
      resetForm();
    } catch (error) {

    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this slug?")) {
      try {
        await axios.delete(`${process.env.NEXT_PUBLIC_API_URL}/slug/${id}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        fetchSlugs();
      } catch (error) {

      }
    }
  };

  const resetForm = () => {
    setFormData({ slug: "", description: "", innerSlugs: [], status: true });
    setEditingSlug(null);
    setShowModal(false);
  };

  const handleEdit = (slug: Slug) => {

    setFormData({
      slug: slug.slug,
      description: slug.description || "",
      innerSlugs: slug.innerSlugs || [],
      status: slug.status,
    });

    setEditingSlug(slug);
    setShowModal(true);
  };

  const filteredSlugs = slugs.filter(slug =>
    slug.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    slug.slug.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 p-2 sm:p-4 lg:p-6">
      <div className="w-full">
        <div className="flex justify-between items-start mb-6 sm:mb-8">
          <div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900">📝 Slug Management</h1>
            <p className="text-sm sm:text-base text-gray-600 mt-1">Manage your product categories and subcategories</p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="bg-gradient-to-r from-[#F6550C] to-orange-600 text-white px-4 py-2.5 rounded-lg flex items-center gap-2 hover:from-orange-600 hover:to-orange-700 transition-all duration-200 shadow-md hover:shadow-lg text-sm font-medium whitespace-nowrap"
          >
            <Plus size={16} />
            Add New
          </button>
        </div>

        <div className="mb-4 sm:mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search slugs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2.5 sm:py-3 border border-gray-300 rounded-xl w-full focus:ring-2 focus:ring-[#F6550C] focus:border-transparent shadow-sm text-sm sm:text-base"
            />
          </div>
        </div>

        <div className="block lg:hidden space-y-3 sm:space-y-4">
          {filteredSlugs.length === 0 ? (
            <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100 text-center">
              <p className="text-gray-500">No slugs found</p>
            </div>
          ) : (
            filteredSlugs.map((slug) => (
              <div key={slug._id} className="bg-white rounded-xl shadow-md p-4 sm:p-5 border border-gray-100 hover:shadow-lg transition-shadow">
                <div className="flex flex-col xs:flex-row xs:justify-between xs:items-start gap-2 xs:gap-0 mb-3">
                  <h3 className="font-semibold text-gray-900 text-base sm:text-lg break-words">{slug.slug}</h3>
                  <span className={`px-2 sm:px-3 py-1 text-xs font-medium rounded-full whitespace-nowrap self-start ${slug.status ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {slug.status ? '✅ Active' : '❌ Inactive'}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-gray-600 mb-3 leading-relaxed break-words">{slug.description || "No description available"}</p>
                {slug.innerSlugs && slug.innerSlugs.length > 0 && (
                  <div className="mb-4">
                    <span className="px-2 sm:px-3 py-1 bg-blue-50 text-blue-700 text-xs font-medium rounded-full border border-blue-200">
                      {slug.innerSlugs.length} inner slug{slug.innerSlugs.length !== 1 ? 's' : ''}
                    </span>
                  </div>
                )}
                <div className="flex flex-col xs:flex-row gap-2 xs:gap-3">
                  <button
                    onClick={() => handleEdit(slug)}
                    className="flex-1 bg-blue-600 text-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm font-medium hover:bg-blue-700 transition-colors flex items-center justify-center gap-1.5 sm:gap-2"
                  >
                    <Edit size={14} className="sm:w-4 sm:h-4" />
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(slug._id)}
                    className="flex-1 bg-red-600 text-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm font-medium hover:bg-red-700 transition-colors flex items-center justify-center gap-1.5 sm:gap-2"
                  >
                    <Trash2 size={14} className="sm:w-4 sm:h-4" />
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="hidden lg:block bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">📝 Slug Name</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">📄 Description</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Inner Slugs</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">🔄 Status</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">⚡ Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {filteredSlugs.map((slug) => (
                  <tr key={slug._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">{slug.slug}</td>
                    <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate">{slug.description || "No description"}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {slug.innerSlugs && slug.innerSlugs.length > 0 ? (
                        <span className="px-3 py-1 bg-blue-50 text-blue-700 text-xs font-medium rounded-full border border-blue-200">
                          {slug.innerSlugs.length} inner slug{slug.innerSlugs.length !== 1 ? 's' : ''}
                        </span>
                      ) : (
                        <span className="text-gray-400">No inner slugs</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 text-xs font-medium rounded-full ${slug.status ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {slug.status ? '✅ Active' : '❌ Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => handleEdit(slug)}
                          className="text-blue-600 hover:text-blue-800 hover:bg-blue-50 p-2 rounded-lg transition-all"
                          title="Edit slug"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(slug._id)}
                          className="text-red-600 hover:text-red-800 hover:bg-red-50 p-2 rounded-lg transition-all"
                          title="Delete slug"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {showModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 overflow-y-auto p-2 sm:p-4">
            <div className="bg-white rounded-lg p-4 sm:p-6 w-full max-w-md my-4 sm:my-8 max-h-[95vh] sm:max-h-[90vh] overflow-y-auto">
              <h2 className="text-base sm:text-lg lg:text-xl font-bold mb-4">{editingSlug ? 'Edit Slug' : 'Add New Slug'}</h2>
              <form onSubmit={handleSubmit}>
                <div className="mb-4">
                  <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">Slug</label>
                  <input
                    type="text"
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm sm:text-base"
                    required
                  />
                </div>
                <div className="mb-4">
                  <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm sm:text-base"
                    rows={3}
                  />
                </div>
                <div className="mb-4">
                  <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2">Inner Slugs</label>
                  <div className="space-y-2">
                    {formData.innerSlugs.map((innerSlug, index) => (
                      <div key={index} className="flex flex-col xs:flex-row gap-2">
                        <input
                          type="text"
                          value={innerSlug}
                          onChange={(e) => {
                            const newInnerSlugs = [...formData.innerSlugs];
                            newInnerSlugs[index] = e.target.value;
                            setFormData({ ...formData, innerSlugs: newInnerSlugs });
                          }}
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm sm:text-base"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const newInnerSlugs = formData.innerSlugs.filter((_, i) => i !== index);
                            setFormData({ ...formData, innerSlugs: newInnerSlugs });
                          }}
                          className="px-3 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 text-xs sm:text-sm"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, innerSlugs: [...formData.innerSlugs, ''] })}
                      className="w-full xs:w-auto px-3 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 text-xs sm:text-sm"
                    >
                      Add Inner Slug
                    </button>
                  </div>
                </div>
                <div className="mb-6">
                  <label className="flex items-center text-xs sm:text-sm">
                    <input
                      type="checkbox"
                      checked={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.checked })}
                      className="mr-2"
                    />
                    Active
                  </label>
                </div>
                <div className="flex flex-col xs:flex-row justify-end gap-2">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 w-full xs:w-auto text-xs sm:text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#F6550C] text-white rounded-md hover:bg-orange-600 w-full xs:w-auto text-xs sm:text-sm"
                  >
                    {editingSlug ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}