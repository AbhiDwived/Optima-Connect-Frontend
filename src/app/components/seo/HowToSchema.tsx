import JsonLd from "./JsonLd";

export interface HowToStep {
  name: string;
  text: string;
  image?: string;
}

export default function HowToSchema({
  name,
  description,
  steps,
}: {
  name: string;
  description?: string;
  steps: HowToStep[];
}) {
  if (steps.length === 0) return null;

  const data = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name,
    description,
    step: steps.map((step) => ({
      "@type": "HowToStep",
      name: step.name,
      text: step.text,
      image: step.image,
    })),
  };

  return <JsonLd data={data} />;
}
