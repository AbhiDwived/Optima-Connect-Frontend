import JsonLd from "./JsonLd";
import { SITE_URL } from "./seoConstants";

export interface BreadcrumbCrumb {
  name: string;
  path: string; 
}

export default function BreadcrumbSchema({ crumbs }: { crumbs: BreadcrumbCrumb[] }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => {
      const fullUrl = crumb.path.startsWith("http")
        ? crumb.path
        : `${SITE_URL}${crumb.path.startsWith("/") ? "" : "/"}${crumb.path}`;
      return {
        "@type": "ListItem",
        position: index + 1,
        name: crumb.name,
        item: fullUrl,
      };
    }),
  };

  return <JsonLd data={data} />;
}
