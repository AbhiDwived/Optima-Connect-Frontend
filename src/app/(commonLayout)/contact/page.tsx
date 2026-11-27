import { Metadata } from "next";
import React from "react";
import ContactUs from "../components/ui/ContactUs/ContactUs";

export const metadata: Metadata = {
  title: "Contact Customer Support & Industrial Helpdesk",
  description:
    "Have questions or need procurement support? Contact Optima Connect for buyer inquiries, bulk order assistance or order support.",
  keywords: [
    "contact Optima Connect",
    "Optima Connect customer care",
    "industrial store contact",
    "B2B helpdesk India",
    "buyer support",
    "bulk inquiry support",
  ],
  alternates: {
    canonical: "/contact",
  },
};

const contact = () => {
  return (
    <div>
      <ContactUs></ContactUs>
    </div>
  );
};

export default contact;
