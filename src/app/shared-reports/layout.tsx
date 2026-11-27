import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shared Report",
  description: "Shared reports viewer on Optima Connect.",
  robots: { index: false, follow: false },
};

export default function SharedReportsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
