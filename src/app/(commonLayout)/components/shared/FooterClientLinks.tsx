"use client";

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
