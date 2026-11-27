import JsonLd from "./JsonLd";
import { SITE_NAME } from "./seoConstants";

export default function DatasetSchema({
  name,
  description,
  url,
  datePublished,
}: {
  name: string;
  description: string;
  url: string;
  datePublished?: string;
}) {
  const data = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name,
    description,
    url,
    datePublished,
    creator: {
      "@type": "Organization",
      name: SITE_NAME,
    },
  };

  return <JsonLd data={data} />;
}
