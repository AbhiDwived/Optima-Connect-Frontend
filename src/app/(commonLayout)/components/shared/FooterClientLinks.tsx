"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, FileText, Phone } from "lucide-react";
import { FaFacebookF, FaInstagram, FaWhatsapp } from "react-icons/fa";
import { SUPPORT_PHONE_NUMBER, buildWhatsAppUrl } from "@/lib/constants/contact";
import { trackLeadEvent } from "@/app/lib/analyticsEcommerce";

type FooterLink = { label: string; href: string };
type FooterGroup = { id: string; title: string; links: FooterLink[] };

const FOOTER_GROUPS: FooterGroup[] = [
  {
    id: "company",
    title: "Company",
    links: [
      { label: "About Us", href: "/about" },
      { label: "All Products", href: "/products" },
      { label: "Brands", href: "/brand" },
      { label: "Blog", href: "/blog" },
      { label: "Contact Us", href: "/contact" },
    ],
  },
  {
    id: "categories",
    title: "Categories",
    links: [
      { label: "Electrical Testers", href: "/category/electrical-testers" },
      { label: "Measuring Instruments", href: "/category/measuring-instruments" },
      { label: "Measuring Tools", href: "/category/measuring-tools" },
      { label: "Soldering", href: "/category/soldering" },
      { label: "Hand Tools", href: "/category/hand-tools" },
      { label: "Power Tools", href: "/category/power-tools" },
      { label: "All Categories", href: "/category" },
    ],
  },
  {
    id: "help",
    title: "Help",
    links: [
      { label: "Request a Quote", href: "/request-quote" },
      { label: "Bulk Orders", href: "/bulk-order" },
      { label: "My Inquiries", href: "/my-inquiries" },
      { label: "FAQs", href: "/faq" },
      { label: "Terms of Use", href: "/terms-of-use" },
      { label: "Privacy Policy", href: "/privacy-policy" },
    ],
  },
];

const FOOTER_WHATSAPP_MESSAGE = "Hi Optima Connect, I need a quote for the following products:";

/** Quote / WhatsApp / Call buttons in the footer CTA band. */
export const FooterCtaActions = () => (
  <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
    <Link
      href="/request-quote"
      prefetch={false}
      className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#c2410c] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#9a3412]"
    >
      <FileText className="h-4 w-4" aria-hidden="true" />
      Request a Quote
    </Link>
    <a
      href={buildWhatsAppUrl(FOOTER_WHATSAPP_MESSAGE)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => trackLeadEvent("whatsapp_click", { source: "footer_cta" })}
      className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#128C4A] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0E7039]"
    >
      <FaWhatsapp className="h-4 w-4" aria-hidden="true" />
      WhatsApp Us
    </a>
    <a
      href={`tel:+${SUPPORT_PHONE_NUMBER}`}
      onClick={() => trackLeadEvent("call_click", { source: "footer_cta" })}
      className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/25 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
    >
      <Phone className="h-4 w-4" aria-hidden="true" />
      Call Us
    </a>
  </div>
);

export const FooterSocialLinks = () => (
  <div className="mt-3 flex items-center gap-2.5">
    {[
      { label: "Facebook", href: "https://facebook.com/OptimaConnect", Icon: FaFacebookF },
      { label: "Instagram", href: "https://instagram.com/optimaconnect.in", Icon: FaInstagram },
      { label: "WhatsApp", href: buildWhatsAppUrl("Hi Optima Connect"), Icon: FaWhatsapp },
    ].map(({ label, href, Icon }) => (
      <a
        key={label}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={label}
        onClick={label === "WhatsApp" ? () => trackLeadEvent("whatsapp_click", { source: "footer_social" }) : undefined}
        className="flex h-11 w-11 items-center justify-center rounded-full bg-white/5 text-white ring-1 ring-white/15 transition-colors hover:bg-[#c2410c] hover:ring-[#c2410c]"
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
      <form onSubmit={handleSubmit} className="flex flex-col gap-2">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@company.com"
          required
          aria-label="Your email address for price updates"
          className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm text-white placeholder-slate-400 focus:border-orange-400 focus:outline-none focus:ring-1 focus:ring-orange-400"
        />
        <button
          type="submit"
          disabled={status === "loading"}
          className="w-full cursor-pointer rounded-lg bg-white px-3 py-2.5 text-sm font-semibold text-[#0A3D62] transition-colors hover:bg-orange-50 disabled:opacity-60"
        >
          {status === "loading" ? "Subscribing..." : "Subscribe"}
        </button>
      </form>
      {status === "success" && <p className="mt-2 text-xs text-emerald-300">{msg}</p>}
      {status === "error" && <p className="mt-2 text-xs text-red-300">{msg}</p>}
    </div>
  );
};

/** Link columns: 3 columns on tablet/desktop, collapsible accordions on mobile. */
const FooterClientLinks = () => {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const toggle = (id: string) => setOpen((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 sm:gap-6">
      {FOOTER_GROUPS.map((group) => {
        const isOpen = !!open[group.id];
        return (
          <div key={group.id} className="border-b border-white/10 sm:border-0">
            <h3 className="footer-heading text-sm font-semibold uppercase tracking-wider">
              <button
                type="button"
                onClick={() => toggle(group.id)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between py-3 text-left sm:pointer-events-none sm:cursor-default sm:py-0"
              >
                {group.title}
                <ChevronDown
                  className={`h-4 w-4 text-slate-400 transition-transform sm:hidden ${isOpen ? "rotate-180" : ""}`}
                  aria-hidden="true"
                />
              </button>
            </h3>
            <ul className={`space-y-0.5 pb-3 text-sm sm:mt-4 sm:block sm:pb-0 ${isOpen ? "block" : "hidden"}`}>
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    prefetch={false}
                    className="inline-block py-1.5 text-slate-300 transition-colors hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
};

export default FooterClientLinks;
