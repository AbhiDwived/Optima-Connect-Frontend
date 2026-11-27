import JsonLd from "./JsonLd";
import { SITE_URL, SITE_NAME, SITE_LOGO, SITE_DESCRIPTION } from "./seoConstants";

export default function OrganizationSchema() {
  const data = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    legalName: "Optima Connect",
    url: SITE_URL,
    logo: SITE_LOGO,
    description: SITE_DESCRIPTION,
    telephone: "+91-9818230418",
    email: "info@optimaconnect.in",
    currenciesAccepted: "INR",
    paymentAccepted: "UPI, Net Banking, Credit Card, Debit Card, NEFT, RTGS",
    areaServed: "IN",
    contactPoint: [
      {
        "@type": "ContactPoint",
        telephone: "+91-9818230418",
        contactType: "sales",
        areaServed: "IN",
        availableLanguage: ["en", "hi"],
      },
    ],
    address: {
      "@type": "PostalAddress",
      streetAddress: "Plot No. 11, Khasra No. 921, Mohan Nagar",
      addressLocality: "Ghaziabad",
      addressRegion: "Uttar Pradesh",
      postalCode: "201007",
      addressCountry: "IN",
    },
    knowsAbout: [
      "Industrial Tools",
      "Electrical Testing Equipment",
      "Digital Multimeters",
      "Digital Clamp Meters",
      "Soldering Stations",
      "Power Tools",
      "Precision Measuring Instruments",
      "ESD Supplies",
    ],
    // Site-wide Merchant Return Policy & Offer Shipping Details for Google Merchant Listings
    // Only URLs that actually exist today — Facebook, Instagram, Twitter/X profile URLs from the footer
    // TODO: Add Google Business Profile, IndiaMART and Justdial URLs later.
    sameAs: [
      "https://facebook.com/OptimaConnect",
      "https://twitter.com/Optima Connect",
      "https://instagram.com/optimaconnect.in",
      "https://www.linkedin.com/company/optimaconnect",
    ],
  };

  return <JsonLd data={data} />;
}
