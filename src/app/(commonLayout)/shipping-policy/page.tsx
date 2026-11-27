import React from "react";
import type { Metadata } from "next";
import ShippingPolicy from "../components/ui/ShippingPolicy/ShippingPolicy";

export const metadata: Metadata = {
  title: "Shipping & Delivery Policy Across India",
  description:
    "Learn about Optima Connect's shipping methods, nationwide delivery timelines across India, GST invoicing, and dispatch process for industrial orders.",
  keywords: [
    "Optima Connect shipping policy",
    "delivery timelines India",
    "industrial tools shipping charges",
    "dispatch policy",
    "pan India delivery",
  ],
  alternates: {
    canonical: "/shipping-policy",
  },
};

const Shipping = () => {
  return (
    <div>
      <ShippingPolicy />
    </div>
  );
};

export default Shipping;
