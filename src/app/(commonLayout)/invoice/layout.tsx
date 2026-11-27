import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tax Invoice",
  description: "View order tax invoice on Optima Connect.",
  robots: { index: false, follow: false },
};

export default function InvoiceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
