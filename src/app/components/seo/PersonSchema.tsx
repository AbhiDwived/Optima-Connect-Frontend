import JsonLd from "./JsonLd";

export interface PersonSchemaInput {
  name: string;
  jobTitle?: string;
  description?: string;
  url?: string;
  image?: string;
}

export default function PersonSchema({ person }: { person: PersonSchemaInput }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: person.name,
    jobTitle: person.jobTitle,
    description: person.description,
    url: person.url,
    image: person.image,
  };

  return <JsonLd data={data} />;
}
