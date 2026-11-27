import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Track Shipment",
  description: "Track industrial order delivery status on Optima Connect.",
  robots: { index: false, follow: false },
};

export default function TrackLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
