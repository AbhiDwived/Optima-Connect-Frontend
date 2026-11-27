"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

export default function NotFoundContent() {
  const router = useRouter();

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] bg-gray-50 text-center px-6 py-16">
      <p className="text-sm font-semibold text-accent-orange-dark tracking-wide uppercase">
        Error 404
      </p>
      <h1 className="text-3xl md:text-5xl font-bold text-gray-800 mt-3">
        Page Not Found
      </h1>
      <p className="text-lg text-gray-600 mt-2 max-w-md">
        The page you&apos;re looking for doesn&apos;t exist or may have been
        moved. Try one of the links below.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="bg-orange-600 text-white px-6 py-2 rounded-lg hover:bg-orange-700 transition"
        >
          Go Home
        </Link>
        <Link
          href="/products"
          className="bg-white border border-gray-300 text-gray-700 px-6 py-2 rounded-lg hover:border-orange-500 hover:text-orange-600 transition"
        >
          Browse Products
        </Link>
        <Link
          href="/category"
          className="bg-white border border-gray-300 text-gray-700 px-6 py-2 rounded-lg hover:border-orange-500 hover:text-orange-600 transition"
        >
          Browse Categories
        </Link>
        <Link
          href="/products"
          className="bg-white border border-gray-300 text-gray-700 px-6 py-2 rounded-lg hover:border-orange-500 hover:text-orange-600 transition"
        >
          Browse Products
        </Link>
        <button
          onClick={() => router.back()}
          className="bg-gray-600 text-white px-6 py-2 rounded-lg hover:bg-gray-700 transition"
        >
          Go Back
        </button>
      </div>

      <p className="text-sm text-gray-500 mt-8">
        Still stuck?{" "}
        <Link href="/contact" className="text-accent-orange-dark hover:underline">
          Contact support
        </Link>
        .
      </p>
    </div>
  );
}
