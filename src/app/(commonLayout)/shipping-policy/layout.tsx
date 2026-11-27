import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shipping Policy – Optima Connect | Delivery & Dispatch Info",
  description:
    "See how shipping works on Optima Connect: dispatch timelines, delivery windows, and fulfillment details for orders placed on our store.",
  keywords: [
    "Optima Connect shipping policy",
    "delivery timelines store",
    "order dispatch information",
  ],
};

export default function ShippingPolicyLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
