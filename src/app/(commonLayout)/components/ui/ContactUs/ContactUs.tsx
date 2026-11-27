"use client";

import { useState } from "react";
import Link from "next/link";
import { User, Mail, MessageCircle, Phone } from "lucide-react";
import GrievanceOfficerSection from "../GrievanceOfficerSection";

const ContactUs = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formStatus, setFormStatus] = useState<string | null>(null);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFormStatus(null);

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.message);

      setFormStatus(data.message);
      setFormData({ name: "", email: "", phone: "", message: "" });
    } catch (err: unknown) {
      setFormStatus((err as Error)?.message || "Failed to send message. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="bg-gray-50 min-h-screen py-6 sm:py-10">
      <div className="max-w-5xl mx-auto px-4 md:px-8">
        {/* Visual Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="text-xs sm:text-sm text-gray-500 mb-6 flex items-center gap-1.5"
        >
          <Link href="/" className="hover:text-orange-600 transition-colors">
            Home
          </Link>
          <span className="text-gray-400">/</span>
          <span className="text-gray-900 font-medium">Contact Us</span>
        </nav>

        <h1 className="text-3xl sm:text-4xl font-bold text-center text-gray-800 mb-6 sm:mb-8">
          Contact Us
        </h1>

        {/* Anti-Fraud / Official Communication Advisory */}
        <div className="mb-6 rounded-xl bg-blue-50 border border-blue-200 p-4 text-xs sm:text-sm text-blue-900 flex items-start gap-3 shadow-sm">
          <span className="text-lg shrink-0">🛡️</span>
          <div>
            <span className="font-semibold">Safe Procurement Warning:</span> Official Optima Connect payment links, quotes, and proforma invoices are shared only from official <span className="font-semibold text-blue-950">@optimaconnect.in</span> email IDs or via our verified phone/WhatsApp <span className="font-semibold text-blue-950">+91 9818230418</span>. We never ask for UPI PINs, passwords, or personal bank account transfers.
          </div>
        </div>

        <div className="bg-white shadow-lg rounded-2xl p-6">
          <form onSubmit={handleSubmit}>
            <div className="space-y-6">
              <div>
                <label
                  htmlFor="name"
                  className="block text-gray-800 font-semibold mb-1"
                >
                  Name
                </label>
                <div className="flex items-center border border-gray-300 rounded-md overflow-hidden focus-within:ring-2 focus-within:ring-orange-500 focus-within:border-orange-500">
                  <div className="px-3 text-gray-500">
                    <User className="w-5 h-5" />
                  </div>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    className="w-full p-3 focus:outline-none"
                    required
                    placeholder="Enter your name"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="email"
                    className="block text-gray-800 font-semibold mb-1"
                  >
                    Email
                  </label>
                  <div className="flex items-center border border-gray-300 rounded-md overflow-hidden focus-within:ring-2 focus-within:ring-orange-500 focus-within:border-orange-500">
                    <div className="px-3 text-gray-500">
                      <Mail className="w-5 h-5" />
                    </div>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      className="w-full p-3 focus:outline-none"
                      required
                      placeholder="Enter your email"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="phone"
                    className="block text-gray-800 font-semibold mb-1"
                  >
                    Phone / WhatsApp Number
                  </label>
                  <div className="flex items-center border border-gray-300 rounded-md overflow-hidden focus-within:ring-2 focus-within:ring-orange-500 focus-within:border-orange-500">
                    <div className="px-3 text-gray-500">
                      <Phone className="w-5 h-5" />
                    </div>
                    <input
                      type="tel"
                      id="phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      className="w-full p-3 focus:outline-none"
                      required
                      placeholder="Enter phone number (e.g. 98182 30418)"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="message"
                  className="block text-gray-800 font-semibold mb-1"
                >
                  Message
                </label>
                <div className="flex items-start border border-gray-300 rounded-md overflow-hidden focus-within:ring-2 focus-within:ring-orange-500 focus-within:border-orange-500">
                  <div className="px-3 pt-3 text-gray-500">
                    <MessageCircle className="w-5 h-5" />
                  </div>
                  <textarea
                    id="message"
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    className="w-full p-3 focus:outline-none"
                    required
                    rows={5}
                    placeholder="Enter your message"
                  />
                </div>
              </div>

              {formStatus && (
                <div className={formStatus.includes("successfully") ? "text-green-600 font-medium" : "text-red-600 font-medium"}>
                  {formStatus}
                </div>
              )}

              <button
                type="submit"
                className="w-full mt-4 py-3 bg-orange-500 text-white font-semibold rounded-md hover:bg-orange-600 transition"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Submitting..." : "Send Message"}
              </button>
            </div>
          </form>
        </div>

        <GrievanceOfficerSection />
      </div>
    </section>
  );
};

export default ContactUs;
