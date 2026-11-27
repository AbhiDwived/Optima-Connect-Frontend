import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Payment Processing",
  description: "Payment confirmation and callback processing on Optima Connect.",
  robots: { index: false, follow: false },
};

export default function PaymentCallbackLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
