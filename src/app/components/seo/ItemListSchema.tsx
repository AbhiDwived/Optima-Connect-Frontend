import JsonLd from "./JsonLd";
import { SITE_URL } from "./seoConstants";

export interface ItemListEntry {
  name: string;
  url: string;
}

export default function ItemListSchema({ items }: { items: ItemListEntry[] }) {
  if (items.length === 0) return null;

  const data = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: item.url.startsWith("http") ? item.url : `${SITE_URL}${item.url}`,
      name: item.name,
    })),
  };

  return <JsonLd data={data} />;
}
