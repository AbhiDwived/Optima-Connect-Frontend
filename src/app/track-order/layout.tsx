import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Track Order",
  description: "Track shipment and delivery status of your Optima Connect order.",
  robots: { index: false, follow: false },
};

export default function TrackOrderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
