import { Metadata } from "next";

export const metadata: Metadata = {
  title: "About Us \u2013 Optima Connect | B2B Procurement Platform for India",
  description:
    "Optima Connect connects Indian MSMEs and enterprises with verified industrial suppliers\u2014compare pricing, request bulk quotes, and order with confidence.",
  keywords: [
    "about Optima Connect",
    "industrial store India",
    "trusted industrial supplier",
    "industrial tools supplier India",
    "B2B industrial supplier",
    "B2B procurement India",
  ],
};

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
