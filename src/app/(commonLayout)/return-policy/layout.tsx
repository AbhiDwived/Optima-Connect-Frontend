import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Return & Refund Policy – Optima Connect B2B Store",
  description:
    "Understand Optima Connect's return and refund policy, including eligible return windows, non-returnable items, and how order refunds are processed.",
  keywords: [
    "Optima Connect return policy",
    "refund policy store",
    "return window eligibility",
  ],
};

export default function ReturnPolicyLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
