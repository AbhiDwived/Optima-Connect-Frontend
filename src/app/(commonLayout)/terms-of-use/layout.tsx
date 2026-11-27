import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Use – Optima Connect | Store Terms & Rules",
  description:
    "Read Optima Connect's Terms of Use covering buyer responsibilities, order rules, and store conduct on our B2B industrial platform.",
  keywords: [
    "Optima Connect terms of use",
    "store terms and conditions",
    "B2B platform rules",
  ],
};

export default function TermsOfUseLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
