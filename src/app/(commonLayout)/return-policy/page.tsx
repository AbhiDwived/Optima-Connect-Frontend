import type { Metadata } from "next";
import ReturnRefundPolicy from "../components/ui/ReturnRefundPolicy/ReturnRefundPolicy";

export const metadata: Metadata = {
  title: "Return, Replacement & Refund Policy",
  description:
    "Review the return, replacement, and refund policy on Optima Connect for industrial equipment, tools, and electronics purchased from Optima Connect.",
  keywords: [
    "Optima Connect return policy",
    "refund policy",
    "replacement policy",
    "30 day easy returns",
    "industrial tools warranty claim",
  ],
  alternates: {
    canonical: "/return-policy",
  },
};

export default function Page() {
  return <ReturnRefundPolicy />;
}
