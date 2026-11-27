"use client";

import { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import { sendGtagEvent, trackLeadEvent } from "@/app/lib/analyticsEcommerce";
import { saveStoredCustomerContact, getStoredCustomerContact } from "@/lib/utils/inquiryHelper";
import { identifyContact } from "@/app/lib/tracker";
import { buildWhatsAppUrl, SUPPORT_PHONE_FORMATTED } from "@/lib/constants/contact";
import { FaWhatsapp } from "react-icons/fa";

const RequestQuoteForm = () => {
  const authUser = useSelector((state: RootState) => state.auth.user);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    quantity: "",
    message: "",
  });
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [submittedWhatsAppUrl, setSubmittedWhatsAppUrl] = useState("");

  // Pre-fill user details if logged in or stored from previous interactions
  useEffect(() => {
    if (authUser) {
      setFormData((prev) => ({
        ...prev,
        name: prev.name || authUser.name || (authUser as any).firstName || "",
        email: prev.email || authUser.email || "",
        phone: prev.phone || authUser.phone || (authUser as any).phoneNumber || "",
      }));
    } else {
      const stored = getStoredCustomerContact();
      if (stored) {
        setFormData((prev) => ({
          ...prev,
          name: prev.name || stored.name || "",
          email: prev.email || stored.email || "",
          phone: prev.phone || stored.phone || "",
        }));
      }
    }
  }, [authUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const quantity = parseInt(formData.quantity, 10);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setStatus("error");
      setErrorMessage("Please enter a valid quantity.");
      return;
    }

    const cleanPhoneDigits = formData.phone.replace(/\D/g, "");
    if (cleanPhoneDigits.length < 10) {
      setStatus("error");
      setErrorMessage("Please enter a valid 10-digit mobile number.");
      return;
    }

    setStatus("submitting");

    try {
      const response = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          quantity,
          source: "general",
        }),
      });

      const data = await response.json().catch(() => null);

      if (response.ok) {
        if (formData.phone || formData.email) {
          saveStoredCustomerContact({
            name: formData.name.trim(),
            email: formData.email.trim(),
            phone: formData.phone.trim(),
          });
          identifyContact({
            name: formData.name.trim(),
            email: formData.email.trim(),
            phone: formData.phone.trim(),
          });
        }

        // Construct complete formatted message for Admin WhatsApp
        const formattedWhatsAppMessage = [
          `*New Bulk Order RFQ - Optima Connect*`,
          `━━━━━━━━━━━━━━━━━━━━`,
          `👤 *Customer Name:* ${formData.name.trim()}`,
          `📞 *Phone:* ${formData.phone.trim()}`,
          `✉️ *Email:* ${formData.email.trim()}`,
          `📦 *Required Quantity:* ${quantity} Units`,
          `📝 *Requirement / Specifications:*`,
          formData.message.trim(),
          `━━━━━━━━━━━━━━━━━━━━`,
          `Source: Bulk Order Form (optimaconnect.in)`,
        ].join("\n");

        const waUrl = buildWhatsAppUrl(formattedWhatsAppMessage);
        setSubmittedWhatsAppUrl(waUrl);

        // Open Admin WhatsApp directly with complete details pre-filled
        if (typeof window !== "undefined") {
          window.open(waUrl, "_blank");
        }

        sendGtagEvent("generate_lead", {
          event_category: "Lead Generation",
          event_label: "rfq",
          lead_type: "rfq",
          page_path: window.location.pathname,
          quantity: quantity,
          currency: "INR",
          value: 1,
        });
        sendGtagEvent("whatsapp_click", {
          source: "bulk_order_form",
          page_path: window.location.pathname,
        });
        trackLeadEvent("quote_submit", { source: "request_quote_form" });
        setStatus("success");
        setFormData({ name: "", email: "", phone: "", quantity: "", message: "" });
      } else {
        setStatus("error");
        setErrorMessage(data?.message || data?.errorMessages?.[0]?.message || "Something went wrong submitting your request. Please try again.");
      }
    } catch {
      setStatus("error");
      setErrorMessage("Something went wrong submitting your request. Please check your connection and try again.");
    }
  };

  if (status === "success") {
    return (
      <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl p-6 text-center space-y-4">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 mx-auto">
          <FaWhatsapp className="w-6 h-6" />
        </div>
        <div>
          <p className="font-bold text-base text-gray-900">Your bulk request has been submitted!</p>
          <p className="text-xs sm:text-sm text-gray-600 mt-1 max-w-md mx-auto">
            Your inquiry has been recorded and the complete requirement has been forwarded to our admin team.
          </p>
        </div>

        {submittedWhatsAppUrl && (
          <div className="pt-1">
            <a
              href={submittedWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-xs sm:text-sm shadow-sm transition-all"
            >
              <FaWhatsapp className="w-4 h-4" />
              <span>Send Complete Message on WhatsApp ({SUPPORT_PHONE_FORMATTED})</span>
            </a>
            <p className="text-[11px] text-gray-500 mt-1.5">
              If WhatsApp did not open automatically, click the button above to send your message directly.
            </p>
          </div>
        )}

        <div className="pt-2 border-t border-emerald-100 flex items-center justify-center gap-4 text-xs">
          <a href="/my-inquiries" className="text-orange-600 hover:underline font-medium">
            View My Inquiries
          </a>
          <span className="text-gray-300">|</span>
          <button
            type="button"
            onClick={() => {
              setStatus("idle");
              setSubmittedWhatsAppUrl("");
            }}
            className="text-gray-600 hover:text-gray-900 underline cursor-pointer"
          >
            Submit Another Request
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <input
        type="text"
        placeholder="Your Name *"
        required
        value={formData.name}
        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
        className="w-full p-3 border rounded text-sm"
      />
      <input
        type="email"
        placeholder="Email *"
        required
        value={formData.email}
        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
        className="w-full p-3 border rounded text-sm"
      />
      <input
        type="tel"
        placeholder="Phone Number *"
        required
        value={formData.phone}
        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
        className="w-full p-3 border rounded text-sm"
      />
      <input
        type="number"
        min={1}
        placeholder="Required Quantity *"
        required
        value={formData.quantity}
        onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
        className="w-full p-3 border rounded text-sm"
      />
      <textarea
        placeholder="What do you need? (product, specs, delivery timeline...) *"
        rows={4}
        required
        value={formData.message}
        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
        className="w-full p-3 border rounded text-sm resize-none"
      />

      {status === "error" && (
        <p className="text-sm text-red-600">{errorMessage}</p>
      )}

      <button
        type="submit"
        disabled={status === "submitting"}
        className="w-full py-3 px-4 bg-orange-600 text-white font-semibold rounded-lg hover:bg-orange-700 transition disabled:opacity-50"
      >
        {status === "submitting" ? "Submitting..." : "Submit Request"}
      </button>
    </form>
  );
};

export default RequestQuoteForm;
