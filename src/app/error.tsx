"use client";
import { useEffect } from "react";

const ErrorPage = ({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) => {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mt-10 text-center">
      <p className="text-4xl bg-red-500 text-white p-5 w-[50%] mx-auto rounded-xl">
        Something went wrong!
      </p>
      <p className="text-gray-500 mt-2">
        {"Please try again. If the problem persists, contact support"}
        {error.digest ? ` (reference: ${error.digest})` : ""}.
      </p>
      <button
        onClick={() => reset()}
        className="mt-5 inline-flex items-center justify-center rounded-md border border-red-500 px-4 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
      >
        Try Again
      </button>
    </div>
  );
};

export default ErrorPage;
