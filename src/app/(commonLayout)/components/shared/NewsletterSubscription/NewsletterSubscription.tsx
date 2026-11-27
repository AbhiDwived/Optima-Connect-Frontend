"use client";

import { useState } from "react";
import { MailIcon, CheckCircleIcon } from "lucide-react";
import toast from "react-hot-toast";

export default function Newsletter() {
  const [email, setEmail] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubscribe = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!email) {
      return toast.error("Please enter your email!");
    }

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/newsletter/subscribe`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email }),
        }
      );

      const data = await res.json();

      if (res.ok) {
        setSuccess(true);
        setEmail("");
        toast.success(data.message || "Subscribed successfully!");
      } else {
        toast.error(data.message || "Failed to subscribe!");
      }
    } catch (error) {
      toast.error("Something went wrong. Please try again.");
    }
  };

  return (
    <>
      <section className="relative bg-white py-5 sm:py-8 px-4 sm:px-6 lg:px-10 rounded-3xl shadow-xl my-2 sm:my-4 overflow-hidden">
        <div className="max-w-3xl mx-auto text-center">
          <MailIcon className="w-8 h-8 sm:w-12 sm:h-12 mx-auto mb-3 sm:mb-4 text-[#F85606]" />
          <h2 className="text-xl sm:text-3xl lg:text-4xl font-extrabold mb-3 sm:mb-4 text-gray-900">
            Join Our Newsletter
          </h2>
          <p className="text-sm sm:text-lg lg:text-xl mb-6 sm:mb-8 text-gray-600">
            Get price updates and new arrivals by email.
          </p>

          <form
            onSubmit={handleSubscribe}
            className="flex flex-col sm:flex-row justify-center items-center gap-3 sm:gap-4"
          >
            <input
              id="newsletter-email"
              name="email"
              type="email"
              placeholder="Enter your email"
              aria-label="Enter your email to subscribe to newsletter"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full sm:w-2/3 px-4 py-2.5 sm:px-5 sm:py-3 min-h-[48px] rounded-full border border-gray-300 text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#F85606] shadow-sm text-sm sm:text-base"
            />
            <button
              type="submit"
              className="bg-[#C24500] hover:bg-orange-600 transition-colors text-white px-6 py-2.5 sm:px-8 sm:py-3 min-h-[48px] rounded-full font-semibold shadow-md text-sm sm:text-base cursor-pointer shrink-0"
            >
              Subscribe
            </button>
          </form>

          {success && (
            <p className="mt-4 sm:mt-6 text-green-600 text-sm sm:text-lg flex justify-center items-center gap-2">
              <CheckCircleIcon className="w-4 h-4 sm:w-5 sm:h-5" /> Thanks for subscribing!
            </p>
          )}
        </div>
      </section>
    </>
  );
}
