import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shop Industrial Products \u2013 Optima Connect | Tools & More",
  description:
    "Shop industrial tools, hardware, and safety gear from genuine brands. Filter by category or brand, compare prices, and get fast delivery across India.",
  keywords: [
    "buy industrial tools online India",
    "hardware products online",
    "safety equipment shop India",
    "industrial supplies store",
    "utility products India",
    "shop Optima Connect",
    "industrial products catalogue",
  ],
};

export default function ProductsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
