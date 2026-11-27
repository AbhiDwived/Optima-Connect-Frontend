'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useSelector } from 'react-redux';
import { getUrlParam, getUrlNumberParam, updateUrlParams } from '@/lib/utils/urlParams';
import { RootState } from '@/app/lib/redux/store';
import WithAuth from '@/lib/utils/withAuth';
import { formatDate } from '@/lib/utils/date';
import { FaWhatsapp } from 'react-icons/fa';
import { 
  Search, 
  Trash2, 
  Download, 
  Phone, 
  Mail, 
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Package,
  MessageSquare
} from 'lucide-react';
import toast from 'react-hot-toast';

interface Inquiry {
  _id: string;
  name: string;
  email: string;
  phone: string;
  quantity: number;
  message?: string;
  productId?: string;
  productName?: string;
  productCategory?: string;
  source?: 'product' | 'general' | 'whatsapp';
  status: 'pending' | 'contacted' | 'resolved';
  createdAt: string;
}

function InquiriesPage() {
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [activeTab, setActiveTab] = useState<'all' | 'whatsapp' | 'product' | 'general' | 'pending' | 'resolved'>(() => {
    const val = getUrlParam('tab', 'all') as 'all' | 'whatsapp' | 'product' | 'general' | 'pending' | 'resolved';
    return ['all', 'whatsapp', 'product', 'general', 'pending', 'resolved'].includes(val) ? val : 'all';
  });

  const [categoryFilter, setCategoryFilter] = useState<string>(() => getUrlParam('category', 'all'));
  const [datePreset, setDatePreset] = useState<'all' | 'today' | 'yesterday' | 'last7' | 'last30' | 'thisMonth' | 'custom'>(() => {
    const val = getUrlParam('datePreset', 'all') as 'all' | 'today' | 'yesterday' | 'last7' | 'last30' | 'thisMonth' | 'custom';
    return ['all', 'today', 'yesterday', 'last7', 'last30', 'thisMonth', 'custom'].includes(val) ? val : 'all';
  });
  const [customStartDate, setCustomStartDate] = useState<string>(() => getUrlParam('startDate', ''));
  const [customEndDate, setCustomEndDate] = useState<string>(() => getUrlParam('endDate', ''));
  const [searchTerm, setSearchTerm] = useState<string>(() => getUrlParam('search', ''));
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'name-asc' | 'product-asc' | 'qty-desc'>(() => {
    const val = getUrlParam('sortBy', 'newest') as 'newest' | 'oldest' | 'name-asc' | 'product-asc' | 'qty-desc';
    return ['newest', 'oldest', 'name-asc', 'product-asc', 'qty-desc'].includes(val) ? val : 'newest';
  });
  
  const [currentPage, setCurrentPage] = useState<number>(() => getUrlNumberParam('page', 1));
  const [itemsPerPage, setItemsPerPage] = useState<number>(() => getUrlNumberParam('limit', 25));
  const [expandedInquiryId, setExpandedInquiryId] = useState<string | null>(null);

  const token = useSelector((state: RootState) => state.auth.token);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || '/api';

  useEffect(() => {
    fetchInquiries();
  }, []);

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

  const fetchInquiries = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await fetch(`${apiUrl}/inquiry`, {
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      const data = await response.json();

      if (response.ok) {
        if (Array.isArray(data.data)) {
          setInquiries(data.data);
        } else {
          setError('Invalid data format received from server');
        }
      } else {
        setError(data.error || data.message || 'Failed to fetch inquiries');
      }
    } catch (error: any) {
      setError(error.message || 'Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id: string, status: string) => {
    try {
      const response = await fetch(`${apiUrl}/inquiry/${id}/status`, {
        method: 'PATCH',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ status }),
      });

      if (response.ok) {
        toast.success(`Status updated to ${status}`);
        setInquiries((prev) =>
          prev.map((item) => (item._id === id ? { ...item, status: status as any } : item))
        );
      } else {
        toast.error('Failed to update status');
      }
    } catch (error) {
      toast.error('Error updating status');
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this inquiry?')) return;
    try {
      const response = await fetch(`${apiUrl}/inquiry/${id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: getAuthHeaders(),
      });

      if (response.ok) {
        toast.success('Inquiry deleted');
        setInquiries((prev) => prev.filter((item) => item._id !== id));
      } else {
        toast.error('Failed to delete inquiry');
      }
    } catch (error) {
      toast.error('Error deleting inquiry');
    }
  };

  const uniqueCategories = useMemo(() => {
    const categories = new Set<string>();
    inquiries.forEach((item) => {
      if (item.productCategory && item.productCategory.trim()) {
        categories.add(item.productCategory.trim());
      }
    });
    return Array.from(categories).sort();
  }, [inquiries]);

  const counts = useMemo(() => {
    return {
      all: inquiries.length,
      whatsapp: inquiries.filter((i) => i.source === 'whatsapp').length,
      product: inquiries.filter((i) => i.source === 'product' || !i.source).length,
      general: inquiries.filter((i) => i.source === 'general').length,
      pending: inquiries.filter((i) => i.status === 'pending').length,
      resolved: inquiries.filter((i) => i.status === 'resolved').length,
    };
  }, [inquiries]);

  const filteredInquiries = useMemo(() => {
    return inquiries.filter((item) => {
      if (activeTab === 'whatsapp' && item.source !== 'whatsapp') return false;
      if (activeTab === 'product' && item.source === 'whatsapp') return false;
      if (activeTab === 'general' && item.source !== 'general') return false;
      if (activeTab === 'pending' && item.status !== 'pending') return false;
      if (activeTab === 'resolved' && item.status !== 'resolved') return false;

      if (categoryFilter !== 'all') {
        if (!item.productCategory || item.productCategory.trim() !== categoryFilter) {
          return false;
        }
      }

      if (datePreset !== 'all') {
        const itemDate = new Date(item.createdAt);
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        if (datePreset === 'today') {
          if (itemDate < startOfToday) return false;
        } else if (datePreset === 'yesterday') {
          const startOfYesterday = new Date(startOfToday);
          startOfYesterday.setDate(startOfYesterday.getDate() - 1);
          if (itemDate < startOfYesterday || itemDate >= startOfToday) return false;
        } else if (datePreset === 'last7') {
          const sevenDaysAgo = new Date(startOfToday);
          sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
          if (itemDate < sevenDaysAgo) return false;
        } else if (datePreset === 'last30') {
          const thirtyDaysAgo = new Date(startOfToday);
          thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
          if (itemDate < thirtyDaysAgo) return false;
        } else if (datePreset === 'thisMonth') {
          const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
          if (itemDate < startOfMonth) return false;
        } else if (datePreset === 'custom') {
          if (customStartDate) {
            const start = new Date(customStartDate);
            start.setHours(0, 0, 0, 0);
            if (itemDate < start) return false;
          }
          if (customEndDate) {
            const end = new Date(customEndDate);
            end.setHours(23, 59, 59, 999);
            if (itemDate > end) return false;
          }
        }
      }

      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchesName = item.name?.toLowerCase().includes(query);
        const matchesEmail = item.email?.toLowerCase().includes(query);
        const matchesPhone = item.phone?.toLowerCase().includes(query);
        const matchesProduct = item.productName?.toLowerCase().includes(query);
        const matchesCategory = item.productCategory?.toLowerCase().includes(query);
        const matchesMessage = item.message?.toLowerCase().includes(query);

        if (!matchesName && !matchesEmail && !matchesPhone && !matchesProduct && !matchesCategory && !matchesMessage) {
          return false;
        }
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      if (sortBy === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      if (sortBy === 'name-asc') return (a.name || '').localeCompare(b.name || '');
      if (sortBy === 'product-asc') return (a.productName || '').localeCompare(b.productName || '');
      if (sortBy === 'qty-desc') return (b.quantity || 1) - (a.quantity || 1);
      return 0;
    });
  }, [inquiries, activeTab, categoryFilter, datePreset, customStartDate, customEndDate, searchTerm, sortBy]);

  const totalPages = Math.ceil(filteredInquiries.length / itemsPerPage) || 1;
  const paginatedInquiries = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredInquiries.slice(start, start + itemsPerPage);
  }, [filteredInquiries, currentPage, itemsPerPage]);

  const isInitialMount = useRef(true);

  // Sync state changes with URL query parameters so refresh keeps all filters
  useEffect(() => {
    updateUrlParams(
      {
        tab: activeTab,
        category: categoryFilter,
        datePreset,
        startDate: customStartDate,
        endDate: customEndDate,
        search: searchTerm,
        sortBy,
        page: currentPage,
        limit: itemsPerPage,
      },
      {
        tab: 'all',
        category: 'all',
        datePreset: 'all',
        startDate: '',
        endDate: '',
        search: '',
        sortBy: 'newest',
        page: 1,
        limit: 25,
      }
    );
  }, [activeTab, categoryFilter, datePreset, customStartDate, customEndDate, searchTerm, sortBy, currentPage, itemsPerPage]);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    setCurrentPage(1);
  }, [activeTab, categoryFilter, datePreset, customStartDate, customEndDate, searchTerm, itemsPerPage]);

  const clearAllFilters = () => {
    setActiveTab('all');
    setCategoryFilter('all');
    setDatePreset('all');
    setCustomStartDate('');
    setCustomEndDate('');
    setSearchTerm('');
    setSortBy('newest');
    toast.success('Filters cleared');
  };

  const isAnyFilterActive = useMemo(() => {
    return (
      activeTab !== 'all' ||
      categoryFilter !== 'all' ||
      datePreset !== 'all' ||
      Boolean(searchTerm.trim()) ||
      Boolean(customStartDate) ||
      Boolean(customEndDate) ||
      sortBy !== 'newest'
    );
  }, [activeTab, categoryFilter, datePreset, searchTerm, customStartDate, customEndDate, sortBy]);

  const handleExportCSV = async (exportAll = false) => {
    const dataToExport = exportAll ? inquiries : filteredInquiries;
    if (dataToExport.length === 0) {
      toast.error('No inquiry data available to export.');
      return;
    }

    try {
      const formattedRows = dataToExport.map((item) => {
        const itemDate = new Date(item.createdAt);
        const dateStr = itemDate.toLocaleDateString('en-IN');
        const timeStr = itemDate.toLocaleTimeString('en-IN');

        const sourceLabel = item.source === 'whatsapp' 
          ? 'WhatsApp' 
          : item.source === 'general' 
            ? 'General RFQ' 
            : 'Product Form';

        return {
          'Inquiry ID': item._id,
          'Date': dateStr,
          'Time': timeStr,
          'Channel / Source': sourceLabel,
          'Customer Name': item.name || '',
          'Phone Number': item.phone || '',
          'Email Address': item.email || '',
          'Product Name': item.productName || 'General Inquiry',
          'Category': item.productCategory || '',
          'Quantity': item.quantity || 1,
          'Status': item.status ? item.status.toUpperCase() : 'PENDING',
          'Customer Message': item.message || '',
        };
      });

      const { default: Papa } = await import('papaparse');
      const csvString = Papa.unparse(formattedRows, {
        quotes: true,
        header: true,
      });

      const blob = new Blob(['\uFEFF' + csvString], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const dateTag = new Date().toISOString().split('T')[0];
      link.href = url;
      link.setAttribute('download', `OptimaConnect_Inquiries_${exportAll ? 'All' : 'Filtered'}_${dateTag}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success(`Exported ${dataToExport.length} inquiries to Excel CSV!`);
    } catch (err) {
      console.error('Export failed:', err);
      toast.error('Failed to export data');
    }
  };

  if (loading) {
    return (
      <div className="w-full p-8 flex flex-col items-center justify-center min-h-[400px] space-y-3">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
        <p className="text-xs text-gray-500">Loading Inquiries...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full p-8 text-red-500 max-w-lg mx-auto text-center space-y-4">
        <div className="bg-red-50 border border-red-200 rounded-xl p-6">
          <h3 className="font-semibold text-base text-red-800">Unable to load inquiries</h3>
          <p className="text-xs text-red-600 mt-1">{error}</p>
          <button
            onClick={() => { setError(''); fetchInquiries(); }}
            className="mt-4 px-4 py-2 bg-orange-600 text-white font-medium rounded-lg hover:bg-orange-700 transition-all text-xs"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-gray-200">
        <div>
          <h1 className="text-xl font-semibold text-gray-800">Inquiries & Leads</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Manage WhatsApp inquiries, bulk quote requests, and RFQs across the store
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchInquiries}
            className="px-3 py-1.5 text-xs font-normal text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
            title="Refresh Inquiries"
          >
            <RotateCcw className="w-3.5 h-3.5 text-gray-500" />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => handleExportCSV(false)}
            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
            title="Download filtered inquiries as Excel/CSV"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Download Excel ({filteredInquiries.length})</span>
          </button>

          {filteredInquiries.length !== inquiries.length && (
            <button
              type="button"
              onClick={() => handleExportCSV(true)}
              className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-normal transition-all flex items-center gap-1 cursor-pointer"
              title="Download all inquiries"
            >
              <Download className="w-3.5 h-3.5 text-gray-500" />
              <span>All ({inquiries.length})</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs scrollbar-none border-b border-gray-200">
        <button
          type="button"
          onClick={() => setActiveTab('all')}
          className={`px-3 py-1.5 font-medium rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
            activeTab === 'all'
              ? 'bg-[#0A3D62] text-white shadow-xs'
              : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <span>All Leads</span>
          <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-normal ${activeTab === 'all' ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-700'}`}>
            {counts.all}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('whatsapp')}
          className={`px-3 py-1.5 font-medium rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
            activeTab === 'whatsapp'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-emerald-700 hover:bg-emerald-50'
          }`}
        >
          <FaWhatsapp className="text-sm" />
          <span>WhatsApp</span>
          <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-normal ${activeTab === 'whatsapp' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800'}`}>
            {counts.whatsapp}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('product')}
          className={`px-3 py-1.5 font-medium rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
            activeTab === 'product'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-blue-700 hover:bg-blue-50'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          <span>Product RFQs</span>
          <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-normal ${activeTab === 'product' ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-800'}`}>
            {counts.product}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('general')}
          className={`px-3 py-1.5 font-medium rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
            activeTab === 'general'
              ? 'bg-purple-600 text-white shadow-xs'
              : 'text-purple-700 hover:bg-purple-50'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>General RFQs</span>
          <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-normal ${activeTab === 'general' ? 'bg-white/20 text-white' : 'bg-purple-100 text-purple-800'}`}>
            {counts.general}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('pending')}
          className={`px-3 py-1.5 font-medium rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
            activeTab === 'pending'
              ? 'bg-amber-600 text-white shadow-xs'
              : 'text-amber-700 hover:bg-amber-50'
          }`}
        >
          <span>⏳ Pending</span>
          <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-normal ${activeTab === 'pending' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'}`}>
            {counts.pending}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('resolved')}
          className={`px-3 py-1.5 font-medium rounded-lg transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
            activeTab === 'resolved'
              ? 'bg-green-600 text-white shadow-xs'
              : 'text-green-700 hover:bg-green-50'
          }`}
        >
          <span>✅ Resolved</span>
          <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-normal ${activeTab === 'resolved' ? 'bg-white/20 text-white' : 'bg-green-100 text-green-800'}`}>
            {counts.resolved}
          </span>
        </button>
      </div>

      <div className="bg-white p-2.5 rounded-lg border border-gray-200 shadow-2xs flex flex-wrap items-center justify-between gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by customer, phone, product, or message..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-md focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0A3D62] font-normal text-gray-800"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-md focus:outline-none font-normal text-gray-700 cursor-pointer"
          >
            <option value="all">All Categories ({uniqueCategories.length})</option>
            {uniqueCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={datePreset}
            onChange={(e) => setDatePreset(e.target.value as any)}
            className="px-2.5 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-md focus:outline-none font-normal text-gray-700 cursor-pointer"
          >
            <option value="all">All Dates</option>
            <option value="today">Today</option>
            <option value="yesterday">Yesterday</option>
            <option value="last7">Last 7 Days</option>
            <option value="last30">Last 30 Days</option>
            <option value="thisMonth">This Month</option>
            <option value="custom">Custom Date...</option>
          </select>

          {datePreset === 'custom' && (
            <div className="flex items-center gap-1">
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="px-2 py-1 text-xs border border-gray-200 rounded-md font-normal text-gray-700"
              />
              <span className="text-gray-400 text-xs">-</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="px-2 py-1 text-xs border border-gray-200 rounded-md font-normal text-gray-700"
              />
            </div>
          )}

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-2.5 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-md focus:outline-none font-normal text-gray-700 cursor-pointer"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="name-asc">Customer A-Z</option>
            <option value="product-asc">Product A-Z</option>
            <option value="qty-desc">Quantity High-Low</option>
          </select>

          <select
            value={itemsPerPage}
            onChange={(e) => setItemsPerPage(Number(e.target.value))}
            className="px-2.5 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-md focus:outline-none font-normal text-gray-700 cursor-pointer"
          >
            <option value={10}>10 rows</option>
            <option value={25}>25 rows</option>
            <option value={50}>50 rows</option>
            <option value={100}>100 rows</option>
            <option value={1000}>All</option>
          </select>

          {isAnyFilterActive && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs text-orange-600 hover:text-orange-700 font-medium px-2 py-1 hover:bg-orange-50 rounded-md transition-colors cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="w-full bg-white rounded-lg border border-gray-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full divide-y divide-gray-200 text-left text-xs">
            <thead className="bg-gray-50 text-gray-500 font-medium uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-4 py-3 font-medium">Source</th>
                <th className="px-4 py-3 font-medium">Customer Contact</th>
                <th className="px-4 py-3 font-medium">Product / Inquiry Details</th>
                <th className="px-4 py-3 text-center font-medium">Qty</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 text-center font-medium">Contact</th>
                <th className="px-4 py-3 text-right font-medium">Update Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {paginatedInquiries.map((inquiry) => {
                const isWhatsApp = inquiry.source === 'whatsapp';
                const isGeneral = inquiry.source === 'general';
                const isExpanded = expandedInquiryId === inquiry._id;

                const cleanPhoneDigits = (inquiry.phone || '').replace(/\D/g, '');
                const directWhatsappNumber = cleanPhoneDigits.length >= 10 
                  ? cleanPhoneDigits.startsWith('91') && cleanPhoneDigits.length > 10
                    ? cleanPhoneDigits
                    : `91${cleanPhoneDigits.slice(-10)}`
                  : '';

                const replyWhatsappUrl = directWhatsappNumber
                  ? `https://wa.me/${directWhatsappNumber}?text=${encodeURIComponent(`Hi ${inquiry.name || 'Customer'}, regarding your inquiry on Optima Connect for ${inquiry.productName || 'our products'}:`)}`
                  : '';

                return (
                  <tr key={inquiry._id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      {isWhatsApp ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-normal bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <FaWhatsapp className="text-emerald-600 text-sm" />
                          WhatsApp
                        </span>
                      ) : isGeneral ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-normal bg-purple-50 text-purple-700 border border-purple-200">
                          <MessageSquare className="w-3.5 h-3.5 text-purple-600" />
                          General RFQ
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-normal bg-blue-50 text-blue-700 border border-blue-200">
                          <Package className="w-3.5 h-3.5 text-blue-600" />
                          Product Form
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 min-w-[200px]">
                      <div className="font-medium text-gray-900 text-xs">
                        {inquiry.name || 'WhatsApp Visitor'}
                      </div>
                      <div className="text-gray-600 flex items-center gap-1 mt-0.5 text-xs font-normal">
                        <Phone className="w-3 h-3 text-orange-600 shrink-0" />
                        <span>
                          {inquiry.phone || 'Phone not provided'}
                        </span>
                      </div>
                      {inquiry.email && !inquiry.email.includes('@visitor.optimaconnect.in') && (
                        <div className="text-gray-500 flex items-center gap-1 mt-0.5 text-[11px] font-normal">
                          <Mail className="w-3 h-3 text-gray-400 shrink-0" />
                          <span className="truncate max-w-[180px]">{inquiry.email}</span>
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3 max-w-[340px]">
                      <div className="text-gray-900 text-xs font-normal line-clamp-2">
                        {inquiry.productName || 'General Bulk Inquiry'}
                      </div>
                      {inquiry.productCategory && (
                        <div className="text-[11px] text-gray-500 font-normal mt-0.5">
                          Category: <span className="text-gray-700">{inquiry.productCategory}</span>
                        </div>
                      )}
                      
                      {inquiry.message && (
                        <div className="mt-1">
                          <button
                            type="button"
                            onClick={() => setExpandedInquiryId(isExpanded ? null : inquiry._id)}
                            className="text-[11px] text-orange-600 hover:text-orange-800 font-normal underline cursor-pointer"
                          >
                            {isExpanded ? 'Hide Message' : 'View Message'}
                          </button>
                          {isExpanded && (
                            <div className="mt-1.5 p-2.5 bg-gray-50 rounded-lg border border-gray-200 text-gray-700 text-[11px] whitespace-pre-wrap leading-relaxed font-normal">
                              {inquiry.message}
                            </div>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3 text-center text-xs font-normal text-gray-700">
                      {inquiry.quantity || 1}
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`px-2.5 py-0.5 text-[11px] font-medium rounded-full ${
                        inquiry.status === 'pending'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : inquiry.status === 'contacted'
                            ? 'bg-indigo-50 text-indigo-800 border border-indigo-200'
                            : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      }`}>
                        {inquiry.status ? inquiry.status.toUpperCase() : 'PENDING'}
                      </span>
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap text-gray-600 text-[11px]">
                      <div className="text-gray-800 font-normal">{formatDate(inquiry.createdAt)}</div>
                      <div className="text-gray-400 font-normal">
                        {new Date(inquiry.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap text-center">
                      <div className="flex items-center justify-center gap-1">
                        {replyWhatsappUrl && (
                          <a
                            href={replyWhatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-md transition-colors inline-block"
                            title="Reply on WhatsApp"
                          >
                            <FaWhatsapp className="w-4 h-4 text-emerald-600" />
                          </a>
                        )}
                        {inquiry.phone && inquiry.phone.replace(/\D/g, '').length >= 10 && (
                          <a
                            href={`tel:${inquiry.phone.replace(/\s+/g, '')}`}
                            className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-md transition-colors inline-block"
                            title="Call customer"
                          >
                            <Phone className="w-4 h-4 text-blue-600" />
                          </a>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <select
                        value={inquiry.status}
                        onChange={(e) => updateStatus(inquiry._id, e.target.value)}
                        className="text-xs border border-gray-200 rounded-md px-2 py-1 bg-white text-gray-700 font-normal focus:outline-none focus:border-[#0A3D62] cursor-pointer"
                      >
                        <option value="pending">Pending</option>
                        <option value="contacted">Contacted</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {paginatedInquiries.length === 0 && (
          <div className="p-10 text-center space-y-2">
            <h3 className="text-sm font-medium text-gray-800">No matching inquiries found</h3>
            <p className="text-xs text-gray-500 font-normal">
              Try adjusting or clearing your filters to see more results.
            </p>
            {isAnyFilterActive && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-2 px-3.5 py-1.5 bg-[#0A3D62] text-white text-xs font-medium rounded-md hover:bg-[#08304e] transition-all"
              >
                Clear All Filters
              </button>
            )}
          </div>
        )}

        <div className="p-3 bg-gray-50 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-normal">
          <div className="text-gray-600">
            Showing <span className="font-medium text-gray-900">{paginatedInquiries.length}</span> of{' '}
            <span className="font-medium text-gray-900">{filteredInquiries.length}</span> inquiries
            {filteredInquiries.length !== inquiries.length && (
              <span className="text-gray-400 font-normal"> (from {inquiries.length} total)</span>
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center gap-1 font-normal">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(1)}
                className="px-2 py-1 rounded border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed font-normal text-[11px]"
              >
                First
              </button>
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                className="px-2.5 py-1 rounded border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed font-normal text-[11px] flex items-center gap-0.5"
              >
                <ChevronLeft className="w-3 h-3" />
                Prev
              </button>
              
              <span className="px-2.5 py-1 bg-[#0A3D62] text-white font-medium rounded text-[11px]">
                {currentPage} / {totalPages}
              </span>

              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                className="px-2.5 py-1 rounded border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed font-normal text-[11px] flex items-center gap-0.5"
              >
                Next
                <ChevronRight className="w-3 h-3" />
              </button>
              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(totalPages)}
                className="px-2 py-1 rounded border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed font-normal text-[11px]"
              >
                Last
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["admin"]}>
      <InquiriesPage />
    </WithAuth>
  );
}