import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Order History – Optima Connect",
  description: "View your past orders on Optima Connect.",
  robots: { index: false, follow: false },
};

export default function OrderHistoryLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
