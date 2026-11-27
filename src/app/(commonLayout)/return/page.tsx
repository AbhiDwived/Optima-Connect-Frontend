import { Metadata } from "next";
import { Suspense } from "react";
import ReturnPageClient from "./ReturnPageClient";

export const metadata: Metadata = {
  title: "Return & Refund Requests",
  description: "View and manage your return and refund requests for orders placed on Optima Connect.",
  robots: { index: false, follow: true },
  alternates: {
    canonical: "/return",
  },
};

export default function ReturnPage() {
  return (
    <Suspense fallback={null}>
      <ReturnPageClient />
    </Suspense>
  );
}
