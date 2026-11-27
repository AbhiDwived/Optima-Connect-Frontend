"use client";

import { useState, useEffect } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "react-hot-toast";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import WithAuth from "@/lib/utils/withAuth";
import { formatDate } from "@/lib/utils/date";

interface Contact {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  message: string;
  createdAt: string;
}

function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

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

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/contact`, {
      credentials: 'include',
      headers: getAuthHeaders(),
    })
      .then((r) => r.json())
      .then((d) => setContacts(d.data || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this message?")) return;

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/contact/${id}`, {
        method: "DELETE",
        credentials: "include",
        headers: getAuthHeaders(),
      });

      if (res.ok) {
        setContacts((prev) => prev.filter((c) => c._id !== id));
        toast.success("Message deleted successfully");
      } else {
        toast.error("Failed to delete message");
      }
    } catch (error) {
      toast.error("Failed to delete message");
    }
  };

  if (loading) return <div className="p-6">Loading...</div>;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Contact Messages</h1>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">#</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Phone</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Message</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {contacts.map((c, i) => (
              <tr key={c._id} className="hover:bg-gray-50">
                <td className="px-6 py-4 text-sm text-gray-500">{i + 1}</td>
                <td className="px-6 py-4 font-medium text-sm">{c.name}</td>
                <td className="px-6 py-4 text-sm text-gray-600">{c.email}</td>
                <td className="px-6 py-4 text-sm text-gray-600">
                  {c.phone ? (
                    <a href={`tel:${c.phone}`} className="text-orange-600 hover:underline font-medium">
                      {c.phone}
                    </a>
                  ) : (
                    <span className="text-gray-400">—</span>
                  )}
                </td>
                <td className="px-6 py-4 text-sm text-gray-600 max-w-xs">
                  {expanded === c._id ? (
                    <span>
                      {c.message}{" "}
                      <button onClick={() => setExpanded(null)} className="text-[#F6550C] text-xs ml-1">less</button>
                    </span>
                  ) : (
                    <span>
                      {c.message.length > 60 ? c.message.slice(0, 60) + "..." : c.message}
                      {c.message.length > 60 && (
                        <button onClick={() => setExpanded(c._id)} className="text-[#F6550C] text-xs ml-1">more</button>
                      )}
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 text-sm text-gray-500">
                  {formatDate(c.createdAt)}
                </td>
                <td className="px-6 py-4">
                  <button
                    onClick={() => handleDelete(c._id)}
                    className="text-red-500 hover:text-red-700 transition"
                  >
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {contacts.length === 0 && (
          <div className="text-center py-8 text-gray-500">No contact messages yet</div>
        )}
      </div>
    </div>
  );
}

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["admin"]}>
      <ContactsPage />
    </WithAuth>
  );
}
