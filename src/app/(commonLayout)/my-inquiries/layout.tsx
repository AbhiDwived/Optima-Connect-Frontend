import { Metadata } from "next";

export const metadata: Metadata = {
  title: "My Inquiries – Optima Connect",
  description: "Track your product inquiries on Optima Connect.",
  robots: { index: false, follow: false },
};

export default function MyInquiriesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
