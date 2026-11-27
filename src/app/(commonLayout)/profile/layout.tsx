import { Metadata } from "next";

export const metadata: Metadata = {
  title: "My Account – Optima Connect",
  description: "Manage your Optima Connect account details.",
  robots: { index: false, follow: false },
};

export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
