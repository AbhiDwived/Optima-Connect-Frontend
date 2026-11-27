import JsonLd from "./JsonLd";

export interface FaqEntry {
  question: string;
  answer: string;
}

export default function FaqSchema({ faqs }: { faqs: FaqEntry[] }) {
  if (faqs.length === 0) return null;

  const data = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };

  return <JsonLd data={data} />;
}
