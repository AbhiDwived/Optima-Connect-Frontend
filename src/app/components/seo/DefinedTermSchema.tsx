import JsonLd from "./JsonLd";

export interface DefinedTermEntry {
  term: string;
  definition: string;
}

export default function DefinedTermSchema({
  setName,
  terms,
}: {
  setName: string;
  terms: DefinedTermEntry[];
}) {
  if (terms.length === 0) return null;

  const data = {
    "@context": "https://schema.org",
    "@type": "DefinedTermSet",
    name: setName,
    hasDefinedTerm: terms.map((entry) => ({
      "@type": "DefinedTerm",
      name: entry.term,
      description: entry.definition,
    })),
  };

  return <JsonLd data={data} />;
}
