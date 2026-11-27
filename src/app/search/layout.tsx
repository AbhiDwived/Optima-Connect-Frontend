import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Search Results",
  description:
    "Search industrial tools, equipment, testing instruments, and hardware on Optima Connect.",
  robots: { index: false, follow: true },
};

export default function SearchLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
