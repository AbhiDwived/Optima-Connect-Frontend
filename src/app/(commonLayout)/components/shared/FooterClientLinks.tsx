"use client";

import { useState } from "react";
import { FaFacebookF, FaInstagram, FaWhatsapp } from "react-icons/fa";
import { buildWhatsAppUrl } from "@/lib/constants/contact";
import { trackLeadEvent } from "@/app/lib/analyticsEcommerce";

const SOCIAL_LINKS = [
  { label: "Facebook", href: "https://facebook.com/OptimaConnect", Icon: FaFacebookF },
  { label: "Instagram", href: "https://instagram.com/optimaconnect.in", Icon: FaInstagram },
  { label: "WhatsApp", href: buildWhatsAppUrl("Hi Optima Connect"), Icon: FaWhatsapp },
];

export const FooterSocialLinks = () => (
  <div className="mt-5 flex items-center gap-2.5">
    {SOCIAL_LINKS.map(({ label, href, Icon }) => (
      <a
        key={label}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={label}
        onClick={label === "WhatsApp" ? () => trackLeadEvent("whatsapp_click", { source: "footer_social" }) : undefined}
        className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5 text-white ring-1 ring-white/15 transition-colors hover:bg-[#F39C12] hover:ring-[#F39C12]"
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </a>
    ))}
  </div>
);

export const FooterNewsletterForm = () => {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [msg, setMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setStatus("loading");
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ""}/newsletter/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setStatus("success");
        setEmail("");
        setMsg(data.message || "Subscribed successfully!");
      } else {
        setStatus("error");
        setMsg(data.message || "Failed to subscribe");
      }
    } catch {
      setStatus("error");
      setMsg("Something went wrong");
    }
  };

  return (
    <div>
      <form
        onSubmit={handleSubmit}
        className="flex items-center rounded-full bg-white p-1 pl-4 shadow-lg shadow-black/20"
      >
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Your email address"
          required
          aria-label="Your email address for price updates"
          className="w-full min-w-0 bg-transparent text-sm text-slate-800 placeholder-slate-400 outline-none"
        />
        <button
          type="submit"
          disabled={status === "loading"}
          className="shrink-0 cursor-pointer rounded-full bg-[#c2410c] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#9a3412] disabled:opacity-60"
        >
          {status === "loading" ? "..." : "Subscribe"}
        </button>
      </form>
      {status === "success" && <p className="mt-2 text-xs text-emerald-300">{msg}</p>}
      {status === "error" && <p className="mt-2 text-xs text-red-300">{msg}</p>}
    </div>
  );
};
