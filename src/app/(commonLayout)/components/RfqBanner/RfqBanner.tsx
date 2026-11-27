import Link from "next/link";

export default function RfqBanner() {
  return (
    <section className="w-full px-2 sm:px-4">
      <div className="w-full bg-[#0A3D62] rounded-xl px-5 py-6 sm:px-10 sm:py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-center sm:text-left">
          <h2 className="text-xl sm:text-2xl font-bold text-white">
            Buying in Bulk? Get a Custom Quote
          </h2>
          <p className="mt-1 text-sm sm:text-base text-blue-100">
            Tell us what you need and quantity - our team will respond directly with pricing.
          </p>
        </div>
        <Link
          href="/request-quote"
          className="shrink-0 inline-block bg-orange-600 hover:bg-orange-700 text-white font-semibold px-6 py-3 rounded-lg transition"
        >
          Request a Quote
        </Link>
      </div>
    </section>
  );
}
