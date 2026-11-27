import type { Metadata } from "next";
import PrivacyPolicyClient from "./PrivacyPolicyClient";

export const metadata: Metadata = {
  title: "Privacy Policy & Data Protection Guidelines",
  description:
    "Read the Optima Connect Privacy Policy to understand how we collect, handle, protect, and process user data, order details, and payment information.",
  keywords: [
    "Optima Connect privacy policy",
    "data protection",
    "privacy guidelines",
    "user data security",
    "store privacy policy",
  ],
  alternates: {
    canonical: "/privacy-policy",
  },
};

export default function Page() {
  return <PrivacyPolicyClient />;
}
