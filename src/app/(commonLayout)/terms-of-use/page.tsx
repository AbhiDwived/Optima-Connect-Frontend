import type { Metadata } from "next";
import TermsOfUseClient from "./TermsOfUseClient";

export const metadata: Metadata = {
  title: "Terms of Use & Store Agreement",
  description:
    "Review the terms of use, purchase conditions, intellectual property rights, and governing laws for the Optima Connect store platform.",
  keywords: [
    "terms of use",
    "store user agreement",
    "buyer terms",
    "Optima Connect terms",
    "legal policy",
  ],
  alternates: {
    canonical: "/terms-of-use",
  },
};

export default function Page() {
  return <TermsOfUseClient />;
}
