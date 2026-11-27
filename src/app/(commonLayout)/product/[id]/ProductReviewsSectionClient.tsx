"use client";

import { useState, useCallback, useEffect } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import axios from "axios";
import toast from "react-hot-toast";
import { RootState } from "@/app/lib/redux/store";

const ReviewsSectionUI = dynamic(() => import("../review"), { ssr: true });

interface Reply {
  _id: string;
  userId: string;
  comment: string;
  userName: string;
  timestamp: string;
  isEditing: boolean;
}

interface Review {
  updatedAt: string;
  createdAt: string;
  _id: string;
  userName?: string;
  userId: {
    _id: string;
    name: string;
  };
  timestamp: string;
  rating: number;
  comment: string;
  likes: string[];
  replies: Reply[];
}

interface ProductReviewsSectionClientProps {
  initialReviews: Review[];
  productName?: string;
}

const shuffleArray = <T,>(arr: T[]): T[] =>
  arr
    .map((v) => ({ v, sort: Math.random() }))
    .sort((a, b) => a.sort - b.sort)
    .map(({ v }) => v);

const validateApiUrl = (url: string): boolean => {
  try {
    const parsedUrl = new URL(url);
    const allowedDomains = ["localhost", "127.0.0.1", process.env.NEXT_PUBLIC_API_DOMAIN];
    return allowedDomains.some((domain) => parsedUrl.hostname.includes(domain || ""));
  } catch {
    return false;
  }
};

// Client-side interactivity for the reviews block (like/reply/edit/delete),
// extracted out of productDetails.tsx so the real reviews can be fetched by
// a separate async Server Component (ProductReviewsSection) and streamed in
// via Suspense instead of blocking the product page's initial HTML.
export default function ProductReviewsSectionClient({ initialReviews, productName }: ProductReviewsSectionClientProps) {
  const router = useRouter();
  const authUser = useSelector((state: RootState) => state.auth.user);
  const [reviews, setReviews] = useState<Review[]>(initialReviews);

  const getUserAndToken = () => {
    if (!authUser || !authUser._id) {
      toast.error("Please log in first.");
      const currentPath = window.location.pathname + window.location.search;
      setTimeout(() => router.push(`/login?redirect=${encodeURIComponent(currentPath)}`), 1500);
      return null;
    }
    return { user: authUser, token: "cookie-session" };
  };

  // Static reviews are shuffled client-side only (Math.random), so they're
  // merged in after mount to avoid SSR/CSR markup mismatches - mirrors the
  // previous behavior that lived in productDetails.tsx.
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const staticReviewsModule = await import("../staticReviews.json");
        if (cancelled) return;
        const shuffledStatic = shuffleArray(staticReviewsModule.default as unknown as Review[]);
        setReviews((prev) => [...prev, ...shuffledStatic]);
      } catch (error) {
      }
    }, 1500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  const handleLikeReview = useCallback(async (reviewId: string) => {
    const auth = getUserAndToken();
    if (!auth) return;

    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL;
      if (!baseUrl || !validateApiUrl(baseUrl)) {
        toast.error('Service unavailable');
        return;
      }

      const { data } = await axios.post(
        `${baseUrl}/reviews/like/${encodeURIComponent(reviewId)}`,
        {},
        { headers: { Authorization: `Bearer ${auth.token}` } }
      );

      toast.success("✨ Your feedback has been recorded! Thanks for engaging! 💖");
      setReviews(prevReviews =>
        prevReviews.map(review =>
          review._id === reviewId ? { ...review, likes: data.data.likes } : review
        )
      );
    } catch (error) {
      toast.error("Error toggling like for the review.");
    }
  }, [getUserAndToken]);

  const handleReplyReview = useCallback(async (reviewId: string, replyComment: string) => {
    const auth = getUserAndToken();
    if (!auth) return;

    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL;
      if (!baseUrl || !validateApiUrl(baseUrl)) {
        toast.error('Service unavailable');
        return;
      }

      const { data } = await axios.post(
        `${baseUrl}/reviews/reply/${encodeURIComponent(reviewId)}`,
        { reply: replyComment, userName: auth.user?.name || 'Anonymous' },
        { withCredentials: true, headers: { "Content-Type": "application/json" } }
      );

      toast.success("Replied to the review!");
      setReviews(prevReviews =>
        prevReviews.map(review =>
          review._id === reviewId
            ? {
              ...review,
              replies: [
                ...review.replies,
                {
                  _id: data.newReply?._id,
                  userId: auth.user?._id || '',
                  userName: auth.user?.name || 'Anonymous',
                  comment: replyComment,
                  timestamp: new Date().toISOString(),
                  isEditing: false,
                },
              ],
            }
            : review
        )
      );
    } catch (error) {
      toast.error("Error replying to the review.");
    }
  }, [getUserAndToken]);

  const handleDeleteReply = useCallback(async (reviewId: string, replyId: string) => {
    const auth = getUserAndToken();
    if (!auth) return;

    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL;
      if (!baseUrl || !validateApiUrl(baseUrl)) {
        toast.error('Service unavailable');
        return;
      }

      await axios.delete(
        `${baseUrl}/reviews/delete-reply/${encodeURIComponent(reviewId)}/${encodeURIComponent(replyId)}`,
        { headers: { Authorization: `Bearer ${auth.token}` } }
      );

      toast.success("Reply deleted successfully!");
      setReviews(prevReviews =>
        prevReviews.map(review =>
          review._id === reviewId
            ? { ...review, replies: review.replies.filter(r => r._id !== replyId) }
            : review
        )
      );
    } catch (error) {
      toast.error("Error deleting the reply. Please refresh the page and try again.");
    }
  }, [getUserAndToken]);

  const handleEditReview = useCallback(async (reviewId: string, updatedComment: string) => {
    const auth = getUserAndToken();
    if (!auth) return;

    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL;
      if (!baseUrl || !validateApiUrl(baseUrl)) {
        toast.error('Service unavailable');
        return;
      }

      await axios.put(
        `${baseUrl}/reviews/edit/${encodeURIComponent(reviewId)}`,
        { updatedComment },
        { headers: { Authorization: `Bearer ${auth.token}` } }
      );

      toast.success("Review updated successfully!");
      setReviews(prevReviews =>
        prevReviews.map(review =>
          review._id === reviewId ? { ...review, comment: updatedComment } : review
        )
      );
    } catch (error) {
      toast.error("Error updating the review. Please try again.");
    }
  }, [getUserAndToken]);

  const onUpdateReply = useCallback((reviewId: string, replyId: string, updatedComment: string) => {
    setReviews(prevReviews =>
      prevReviews.map(review =>
        review._id === reviewId
          ? {
            ...review,
            replies: review.replies.map(reply =>
              reply._id === replyId ? { ...reply, comment: updatedComment } : reply
            ),
          }
          : review
      )
    );
  }, []);

  return (
    <ReviewsSectionUI
      reviews={reviews}
      setReviews={setReviews}
      onLikeReview={handleLikeReview}
      onReplyReview={handleReplyReview}
      onDeleteReply={handleDeleteReply}
      onUpdateReply={onUpdateReply}
      onEditReview={handleEditReview}
      productName={productName}
    />
  );
}
