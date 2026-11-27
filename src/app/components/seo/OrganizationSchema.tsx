import JsonLd from "./JsonLd";
import { SITE_URL, SITE_NAME, SITE_LOGO, SITE_DESCRIPTION } from "./seoConstants";
import { HANDLING_DAYS, RETURN_WINDOW_DAYS, TRANSIT_DAYS } from "@/lib/constants/shipping";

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
    hasMerchantReturnPolicy: {
      "@type": "MerchantReturnPolicy",
      applicableCountry: "IN",
      returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
      merchantReturnDays: RETURN_WINDOW_DAYS,
      returnMethod: "https://schema.org/ReturnByMail",
      returnFees: "https://schema.org/ReturnFeesCustomerResponsibility",
      merchantReturnLink: `${SITE_URL}/return-policy`,
    },
    shippingDetails: {
      "@type": "OfferShippingDetails",
      shippingRate: {
        "@type": "MonetaryAmount",
        currency: "INR",
        value: 0,
      },
      shippingDestination: {
        "@type": "DefinedRegion",
        addressCountry: "IN",
      },
      deliveryTime: {
        "@type": "ShippingDeliveryTime",
        handlingTime: {
          "@type": "QuantitativeValue",
          minValue: HANDLING_DAYS.min,
          maxValue: HANDLING_DAYS.max,
          unitCode: "DAY",
        },
        transitTime: {
          "@type": "QuantitativeValue",
          minValue: TRANSIT_DAYS.min,
          maxValue: TRANSIT_DAYS.max,
          unitCode: "DAY",
        },
      },
    },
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
