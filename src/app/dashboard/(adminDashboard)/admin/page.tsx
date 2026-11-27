"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import WithAuth from "@/lib/utils/withAuth";
import { Package, MessageSquareQuote, FileText, Users, ArrowRight } from "lucide-react";

interface Inquiry {
  _id: string;
  name: string;
  phone: string;
  quantity: number;
  productName?: string;
  source?: string;
  status: "pending" | "contacted" | "resolved";
  createdAt: string;
}

const statusStyle: Record<Inquiry["status"], string> = {
  pending: "bg-amber-100 text-amber-800",
  contacted: "bg-blue-100 text-blue-800",
  resolved: "bg-green-100 text-green-800",
};

function AdminOverview() {
  const token = useSelector((state: RootState) => state.auth.token);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";
  const [productCount, setProductCount] = useState<number | null>(null);
  const [quotationCount, setQuotationCount] = useState<number | null>(null);
  const [userCount, setUserCount] = useState<number | null>(null);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const headers: Record<string, string> = {};
    if (token && token !== "cookie-session") headers.Authorization = `Bearer ${token}`;
    const get = (path: string) =>
      fetch(`${apiUrl}${path}`, { credentials: "include", headers })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);

    Promise.all([get("/product?limit=1"), get("/inquiry"), get("/quotation?limit=1"), get("/users?limit=1")]).then(
      ([products, inq, quotes, users]) => {
        setProductCount(products?.meta?.total ?? null);
        setInquiries(Array.isArray(inq?.data) ? inq.data : []);
        setQuotationCount(quotes?.meta?.total ?? (Array.isArray(quotes?.data) ? quotes.data.length : null));
        setUserCount(users?.meta?.total ?? users?.data?.meta?.total ?? null);
        setLoading(false);
      }
    );
  }, [apiUrl, token]);

  const pending = inquiries.filter((i) => i.status === "pending").length;
  const today = new Date().toDateString();
  const todayCount = inquiries.filter((i) => new Date(i.createdAt).toDateString() === today).length;
  const show = (v: number | string | null | undefined) => (loading ? "…" : v ?? "-");

  const cards = [
    { label: "New enquiries (pending)", value: show(pending), sub: `${todayCount} received today`, icon: MessageSquareQuote, href: "/dashboard/admin/inquiries", color: "text-orange-600" },
    { label: "Total enquiries", value: show(inquiries.length), sub: "All time", icon: MessageSquareQuote, href: "/dashboard/admin/inquiries", color: "text-indigo-600" },
    { label: "Quotations", value: show(quotationCount), sub: "Sent to customers", icon: FileText, href: "/dashboard/admin/quotations", color: "text-emerald-600" },
    { label: "Live products", value: show(productCount?.toLocaleString("en-IN")), sub: "Active in catalog", icon: Package, href: "/dashboard/admin/products", color: "text-blue-600" },
    { label: "Registered users", value: show(userCount), sub: "Customer accounts", icon: Users, href: "/dashboard/admin/users", color: "text-rose-600" },
  ];

  return (
    <div className="w-full p-4 sm:p-6 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Optima Connect Admin</h1>
        <p className="text-gray-500 mt-1">Enquiries, quotations and catalog at a glance.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="bg-white border rounded-xl shadow-sm p-5 hover:shadow-md transition">
            <c.icon className={`w-6 h-6 ${c.color}`} />
            <p className="mt-3 text-3xl font-bold text-gray-900">{c.value}</p>
            <p className="text-sm font-medium text-gray-700">{c.label}</p>
            <p className="text-xs text-gray-500 mt-1">{c.sub}</p>
          </Link>
        ))}
      </div>

      <div className="bg-white border rounded-xl shadow-sm">
        <div className="flex items-center justify-between px-5 py-4 border-b">
          <h2 className="text-lg font-semibold text-gray-800">Latest enquiries</h2>
          <Link href="/dashboard/admin/inquiries" className="text-sm font-semibold text-orange-700 inline-flex items-center gap-1">
            View all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Phone</th>
                <th className="px-5 py-3">Product</th>
                <th className="px-5 py-3">Qty</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {inquiries.slice(0, 10).map((i) => (
                <tr key={i._id} className="border-t">
                  <td className="px-5 py-3 whitespace-nowrap">{new Date(i.createdAt).toLocaleDateString("en-IN")}</td>
                  <td className="px-5 py-3">{i.name}</td>
                  <td className="px-5 py-3">{i.phone}</td>
                  <td className="px-5 py-3">{i.productName || "General enquiry"}</td>
                  <td className="px-5 py-3">{i.quantity}</td>
                  <td className="px-5 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${statusStyle[i.status] || ""}`}>{i.status}</span>
                  </td>
                </tr>
              ))}
              {!loading && inquiries.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-gray-400">
                    No enquiries yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <WithAuth requiredRoles={["admin"]}>
      <AdminOverview />
    </WithAuth>
  );
}
