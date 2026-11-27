import JsonLd from "./JsonLd";
import { SITE_URL } from "./seoConstants";

export default function SpeakableSchema({
  path,
  cssSelectors,
}: {
  path: string;
  cssSelectors: string[];
}) {
  const data = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    url: `${SITE_URL}${path}`,
    speakable: {
      "@type": "SpeakableSpecification",
      cssSelector: cssSelectors,
    },
  };

  return <JsonLd data={data} />;
}
