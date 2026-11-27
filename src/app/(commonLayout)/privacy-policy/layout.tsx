import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy – Optima Connect | How We Protect Your Data",
  description:
    "Optima Connect's Privacy Policy explains what data we collect, how it is used and protected, and your rights as a customer of our store.",
  keywords: [
    "Optima Connect privacy policy",
    "data protection store",
    "customer data privacy",
  ],
};

export default function PrivacyPolicyLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
