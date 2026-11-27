import JsonLd from "./JsonLd";

export interface ReviewInput {
  userName: string;
  rating: number;
  comment: string;
  createdAt?: string;
}

export default function ReviewSchema({
  itemName,
  reviews,
}: {
  itemName: string;
  reviews: ReviewInput[];
}) {
  if (reviews.length === 0) return null;

  const data = reviews.map((review) => ({
    "@context": "https://schema.org",
    "@type": "Review",
    itemReviewed: {
      "@type": "Product",
      name: itemName,
    },
    author: {
      "@type": "Person",
      name: review.userName,
    },
    reviewRating: {
      "@type": "Rating",
      ratingValue: review.rating,
      bestRating: 5,
      worstRating: 1,
    },
    reviewBody: review.comment,
    datePublished: review.createdAt,
  }));

  return <JsonLd data={data} />;
}
