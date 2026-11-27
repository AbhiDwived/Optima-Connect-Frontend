import type { Metadata } from "next";
import AboutPageClient from "./AboutPageClient";
import { SITE_URL } from "@/app/lib/sitemapUtils";

export const metadata: Metadata = {
  title: "About Us – India's Trusted B2B Industrial Store",
  description:
    "Connect with verified industrial suppliers on Optima Connect. Compare wholesale pricing, request bulk quotes, and order genuine tools with GST invoicing.",
  keywords: [
    "About Optima Connect",
    "industrial store India",
    "B2B procurement platform",
    "verified industrial suppliers India",
    "tools and equipment store",
    "buy industrial supplies online",
  ],
  alternates: {
    canonical: "/about",
  },
  openGraph: {
    title: "About Us – India's Trusted B2B Industrial Store | Optima Connect",
    description:
      "Optima Connect connects Indian MSMEs, contractors, and enterprises with verified industrial suppliers. Compare pricing, request bulk quotes, and order genuine tools.",
    url: `${SITE_URL}/about`,
    type: "website",
    images: [
      {
        url: "https://www.optimaconnect.in/logo1.png",
        width: 800,
        height: 800,
        alt: "About Optima Connect",
      },
    ],
  },
};

export default function AboutPage() {
  return <AboutPageClient />;
}
