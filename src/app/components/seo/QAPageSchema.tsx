import JsonLd from "./JsonLd";

export interface QAAnswer {
  text: string;
  authorName?: string;
  upvoteCount?: number;
}

export default function QAPageSchema({
  question,
  answers,
}: {
  question: string;
  answers: QAAnswer[];
}) {
  if (answers.length === 0) return null;

  const [accepted, ...rest] = answers;

  const data = {
    "@context": "https://schema.org",
    "@type": "QAPage",
    mainEntity: {
      "@type": "Question",
      name: question,
      acceptedAnswer: {
        "@type": "Answer",
        text: accepted.text,
        author: accepted.authorName ? { "@type": "Person", name: accepted.authorName } : undefined,
        upvoteCount: accepted.upvoteCount,
      },
      suggestedAnswer: rest.map((answer) => ({
        "@type": "Answer",
        text: answer.text,
        author: answer.authorName ? { "@type": "Person", name: answer.authorName } : undefined,
        upvoteCount: answer.upvoteCount,
      })),
    },
  };

  return <JsonLd data={data} />;
}
