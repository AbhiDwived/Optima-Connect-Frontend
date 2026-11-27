import { Metadata } from "next";
import "./blog.css";

export const metadata: Metadata = {
  title: "Blog \u2013 Optima Connect | Industrial & B2B Buying Insights",
  description:
    "Read the Optima Connect blog for expert tips on industrial products, eCommerce trends, shipping insights, and business growth strategies for Indian markets.",
  keywords: [
    "Optima Connect blog",
    "industrial products tips",
    "ecommerce trends India 2025",
    "industrial buying guide India",
    "online shopping insights",
    "industrial store news",
  ],
};

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
