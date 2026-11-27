import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Checkout – Optima Connect",
  description: "Complete your purchase on Optima Connect.",
  robots: { index: false, follow: false },
};

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
