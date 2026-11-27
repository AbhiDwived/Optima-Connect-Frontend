import JsonLd from "./JsonLd";
import { SITE_URL } from "./seoConstants";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";

export interface LocalBusinessInput {
  name: string;
  slug: string;
  description?: string;
  logo?: string;
  phone?: string;
  taxID?: string;
  priceRange?: string;
  address?: {
    streetAddress?: string;
    city?: string;
    state?: string;
    postalCode?: string;
  };
}

export default function LocalBusinessSchema({ business }: { business: LocalBusinessInput }) {
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: business.name,
    url: SITE_URL,
    description: business.description,
    image: business.logo ? (getOptimizedImageUrl(business.logo, '400') || business.logo) : undefined,
    telephone: business.phone || "+91 98182 30418",
    priceRange: business.priceRange || "₹₹",
    currenciesAccepted: "INR",
    areaServed: {
      "@type": "Country",
      name: "India",
    },
    ...(business.taxID ? { taxID: business.taxID } : {}),
  };

  if (business.address) {
    data.address = {
      "@type": "PostalAddress",
      streetAddress: business.address.streetAddress,
      addressLocality: business.address.city,
      addressRegion: business.address.state,
      postalCode: business.address.postalCode,
      addressCountry: "IN",
    };
  }

  return <JsonLd data={data} />;
}
