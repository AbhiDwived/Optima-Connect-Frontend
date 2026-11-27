"use client";

import Link from "next/link";
import { useState } from "react";
const SocialIcon = ({ viewBox, path }: { viewBox: string; path: string }) => (
  <svg viewBox={viewBox} aria-hidden="true" fill="currentColor" className="w-[18px] h-[18px] text-white">
    <path d={path} />
  </svg>
);

const FooterNewsletterForm = () => {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [msg, setMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setStatus("loading");
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || ""}/newsletter/subscribe`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setStatus("success");
        setEmail("");
        setMsg(data.message || "Subscribed successfully!");
      } else {
        setStatus("error");
        setMsg(data.message || "Failed to subscribe");
      }
    } catch {
      setStatus("error");
      setMsg("Something went wrong");
    }
  };

  return (
    <div>
      <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Your email address"
          required
          aria-label="Your email address for price updates"
          className="w-full px-2.5 py-1.5 text-xs rounded bg-[#144D79] border border-[#2B6CB0]/50 text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#F85606]"
        />
        <button
          type="submit"
          disabled={status === "loading"}
          className="px-3 py-1.5 text-xs font-semibold bg-[#c2410c] hover:bg-[#9a3412] text-white rounded transition-colors shrink-0 cursor-pointer disabled:opacity-60"
        >
          {status === "loading" ? "..." : "Join"}
        </button>
      </form>
      {status === "success" && (
        <p className="text-[11px] text-green-300 mt-1">{msg}</p>
      )}
      {status === "error" && (
        <p className="text-[11px] text-red-300 mt-1">{msg}</p>
      )}
    </div>
  );
};

const FooterClientLinks = () => {
  const [openSections, setOpenSections] = useState<{ [key: string]: boolean }>({});

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };
  return (
    <>
      <div>
        <h3
          className="text-base font-semibold mb-2 sm:mb-3 footer-heading md:cursor-default cursor-pointer flex items-center justify-between md:justify-start"
          onClick={() => toggleSection('customerService')}
        >
          Customer Service
          <span className="md:hidden text-xl">
            {openSections.customerService ? '-' : '+'}
          </span>
        </h3>

        <ul className={`space-y-1 text-xs sm:text-sm md:block ${openSections.customerService ? 'block' : 'hidden'}`}>
          <li>
            <Link
              href="/faq"
              prefetch={false}
              className="py-1.5 inline-flex items-center text-gray-200 hover:text-white hover:underline"
            >
              FAQs
            </Link>
          </li>
          <li>
            <Link
              href="/shipping-policy"
              prefetch={false}
              className="py-1.5 inline-flex items-center text-gray-200 hover:text-white hover:underline"
            >
              Shipping Policy
            </Link>
          </li>
          <li>
            <Link
              href="/return-policy"
              prefetch={false}
              className="py-1.5 inline-flex items-center text-gray-200 hover:text-white hover:underline"
            >
              Return & Refund Policy
            </Link>
          </li>
          <li>
            <Link
              href="/terms-of-use"
              prefetch={false}
              className="py-1.5 inline-flex items-center text-gray-200 hover:text-white hover:underline"
            >
              Terms of Use
            </Link>
          </li>
          <li>
            <Link
              href="/privacy-policy"
              prefetch={false}
              className="py-1.5 inline-flex items-center text-gray-200 hover:text-white hover:underline"
            >
              Privacy Policy
            </Link>
          </li>
        </ul>
      </div>

      <div>
        <h3
          className="text-base font-semibold mb-2 sm:mb-3 footer-heading md:cursor-default cursor-pointer flex items-center justify-between md:justify-start"
          onClick={() => toggleSection('quickLinks')}
        >
          Quick Links
          <span className="md:hidden text-xl">
            {openSections.quickLinks ? '-' : '+'}
          </span>
        </h3>
        <ul className={`space-y-1 text-xs sm:text-sm md:block ${openSections.quickLinks ? 'block' : 'hidden'}`}>
          <li>
            <Link
              href="/products"
              prefetch={false}
              className="py-1.5 inline-flex items-center text-gray-200 hover:text-white hover:underline"
            >
              All Products
            </Link>
          </li>
          <li>
            <Link
              href="/category"
              prefetch={false}
              className="py-1.5 inline-flex items-center text-gray-200 hover:text-white hover:underline"
            >
              Categories
            </Link>
          </li>
          <li>
            <Link
              href="/brand"
              prefetch={false}
              className="py-1.5 inline-flex items-center text-gray-200 hover:text-white hover:underline"
            >
              Brands
            </Link>
          </li>
          <li>
            <Link
              href="/about"
              prefetch={false}
              className="py-1.5 inline-flex items-center text-gray-200 hover:text-white hover:underline"
            >
              About Us
            </Link>
          </li>
          <li>
            <Link
              href="/contact"
              prefetch={false}
              className="py-1.5 inline-flex items-center text-gray-200 hover:text-white hover:underline"
            >
              Contact Us
            </Link>
          </li>
          <li>
            <Link
              href="/locations"
              prefetch={false}
              className="py-1.5 inline-flex items-center text-gray-200 hover:text-white hover:underline"
            >
              Industrial Hubs
            </Link>
          </li>
          <li>
            <Link
              href="/blog"
              prefetch={false}
              className="py-1.5 inline-flex items-center text-gray-200 hover:text-white hover:underline"
            >
              Blog
            </Link>
          </li>
        </ul>
      </div>

      <div>
        <h3
          className="text-base font-semibold mb-2 sm:mb-3 footer-heading md:cursor-default cursor-pointer flex items-center justify-between md:justify-start"
          onClick={() => toggleSection('categories')}
        >
          Categories
          <span className="md:hidden text-xl">
            {openSections.categories ? '-' : '+'}
          </span>
        </h3>
        <ul className={`space-y-1 text-xs sm:text-sm md:block ${openSections.categories ? 'block' : 'hidden'}`}>
          <li>
            <Link
              href="/category/power-tools"
              prefetch={false}
              className="py-1.5 inline-flex items-center text-gray-200 hover:text-white hover:underline"
            >
              Power Tools
            </Link>
          </li>
          <li>
            <Link
              href="/category/multimeter"
              prefetch={false}
              className="py-1.5 inline-flex items-center text-gray-200 hover:text-white hover:underline"
            >
              Multimeters
            </Link>
          </li>
          <li>
            <Link
              href="/category/soldering-station"
              prefetch={false}
              className="py-1.5 inline-flex items-center text-gray-200 hover:text-white hover:underline"
            >
              Soldering Stations
            </Link>
          </li>
          <li>
            <Link
              href="/category/clamp-meter"
              prefetch={false}
              className="py-1.5 inline-flex items-center text-gray-200 hover:text-white hover:underline"
            >
              Clamp Meters
            </Link>
          </li>
          <li>
            <Link
              href="/category/vernier-caliper"
              prefetch={false}
              className="py-1.5 inline-flex items-center text-gray-200 hover:text-white hover:underline"
            >
              Vernier Calipers
            </Link>
          </li>
          <li>
            <Link
              href="/category/hot-air-gun"
              prefetch={false}
              className="py-1.5 inline-flex items-center text-gray-200 hover:text-white hover:underline"
            >
              Hot Air Guns
            </Link>
          </li>
          <li>
            <Link
              href="/category/crimping-tools"
              prefetch={false}
              className="py-1.5 inline-flex items-center text-gray-200 hover:text-white hover:underline"
            >
              Crimping Tools
            </Link>
          </li>
        </ul>
      </div>

      <div>
        <h3
          className="text-base font-semibold mb-2 sm:mb-3 footer-heading md:cursor-default cursor-pointer flex items-center justify-between md:justify-start"
          onClick={() => toggleSection('getInTouch')}
        >
          Get in Touch
          <span className="md:hidden text-xl">
            {openSections.getInTouch ? '-' : '+'}
          </span>
        </h3>
        <div className={`md:block ${openSections.getInTouch ? 'block' : 'hidden'}`}>
          <p className="text-xs sm:text-sm mb-1.5 text-gray-200">📞 +91 9818230418</p>
          <p className="text-xs sm:text-sm mb-3 text-gray-200" dangerouslySetInnerHTML={{ __html: "<!--email_off-->✉️ info@optimaconnect.in<!--email_on-->" }} />


          {/* Small footer email signup */}
          <div className="mt-3 pt-3 border-t border-white/10">
            <p className="text-xs text-gray-200 mb-2 leading-tight">
              Get price updates and new arrivals by email.
            </p>
            <FooterNewsletterForm />
          </div>

          <div className="flex items-center gap-3 mt-3">
            <a
              href="https://facebook.com/OptimaConnect"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className="w-12 h-12 min-w-[48px] min-h-[48px] flex items-center justify-center p-2 text-white bg-[#144D79] hover:bg-[#1B6197] border border-[#2B6CB0]/40 rounded-full transition-transform duration-300 hover:scale-110"
            >
              <SocialIcon viewBox="0 0 512 512" path="M512 256C512 114.6 397.4 0 256 0S0 114.6 0 256C0 376 82.7 476.8 194.2 504.5V334.2H141.4V256h52.8V222.3c0-87.1 39.4-127.5 125-127.5 16.2 0 44.2 3.2 55.7 6.4V172c-6-.6-16.5-1-29.6-1-42 0-58.2 15.9-58.2 57.2V256h83.6l-14.4 78.2H287V510.1C413.8 494.8 512 386.9 512 256z" />
            </a>
            <a
              href="https://twitter.com/Optima Connect"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Twitter"
              className="w-12 h-12 min-w-[48px] min-h-[48px] flex items-center justify-center p-2 text-white bg-[#144D79] hover:bg-[#1B6197] border border-[#2B6CB0]/40 rounded-full transition-transform duration-300 hover:scale-110"
            >
              <SocialIcon viewBox="0 0 512 512" path="M459.37 151.716c.325 4.548.325 9.097.325 13.645 0 138.72-105.583 298.558-298.558 298.558-59.452 0-114.68-17.219-161.137-47.106 8.447.974 16.568 1.299 25.34 1.299 49.055 0 94.213-16.568 130.274-44.832-46.132-.975-84.792-31.188-98.112-72.772 6.498.974 12.995 1.624 19.818 1.624 9.421 0 18.843-1.3 27.614-3.573-48.081-9.747-84.143-51.98-84.143-102.985v-1.299c13.969 7.797 30.214 12.67 47.431 13.319-28.264-18.843-46.781-51.005-46.781-87.391 0-19.492 5.197-37.36 14.294-52.954 51.655 63.675 129.3 105.258 216.365 109.807-1.624-7.797-2.599-15.918-2.599-24.04 0-57.828 46.782-104.934 104.934-104.934 30.213 0 57.502 12.67 76.67 33.137 23.715-4.548 46.456-13.32 66.599-25.34-7.798 24.366-24.366 44.833-46.132 57.827 21.117-2.273 41.584-8.122 60.426-16.243-14.292 20.791-32.161 39.308-52.628 54.253z" />
            </a>
            <a
              href="https://instagram.com/optimaconnect.in"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="w-12 h-12 min-w-[48px] min-h-[48px] flex items-center justify-center p-2 text-white bg-[#144D79] hover:bg-[#1B6197] border border-[#2B6CB0]/40 rounded-full transition-transform duration-300 hover:scale-110"
            >
              <SocialIcon viewBox="0 0 448 512" path="M224.1 141c-63.6 0-114.9 51.3-114.9 114.9s51.3 114.9 114.9 114.9S339 319.5 339 255.9 287.7 141 224.1 141zm0 189.6c-41.1 0-74.7-33.5-74.7-74.7s33.5-74.7 74.7-74.7 74.7 33.5 74.7 74.7-33.6 74.7-74.7 74.7zm146.4-194.3c0 14.9-12 26.8-26.8 26.8-14.9 0-26.8-12-26.8-26.8s12-26.8 26.8-26.8 26.8 12 26.8 26.8zm76.1 27.2c-1.7-35.9-9.9-67.7-36.2-93.9-26.2-26.2-58-34.4-93.9-36.2-37-2.1-147.9-2.1-184.9 0-35.8 1.7-67.6 9.9-93.9 36.1s-34.4 58-36.2 93.9c-2.1 37-2.1 147.9 0 184.9 1.7 35.9 9.9 67.7 36.2 93.9s58 34.4 93.9 36.2c37 2.1 147.9 2.1 184.9 0 35.9-1.7 67.7-9.9 93.9-36.2 26.2-26.2 34.4-58 36.2-93.9 2.1-37 2.1-147.8 0-184.8zM398.8 388c-7.8 19.6-22.9 34.7-42.6 42.6-29.5 11.7-99.5 9-132.1 9s-102.7 2.6-132.1-9c-19.6-7.8-34.7-22.9-42.6-42.6-11.7-29.5-9-99.5-9-132.1s-2.6-102.7 9-132.1c7.8-19.6 22.9-34.7 42.6-42.6 29.5-11.7 99.5-9 132.1-9s102.7-2.6 132.1 9c19.6 7.8 34.7 22.9 42.6 42.6 11.7 29.5 9 99.5 9 132.1s2.7 102.7-9 132.1z" />
            </a>
          </div>
        </div>
      </div>
    </>
  );
};

export default FooterClientLinks;
