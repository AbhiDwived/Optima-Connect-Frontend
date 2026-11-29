import Link from "next/link";
import { Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { SUPPORT_PHONE_FORMATTED, SUPPORT_PHONE_NUMBER } from "@/lib/constants/contact";
import FooterClientLinks, { FooterCtaActions, FooterNewsletterForm, FooterSocialLinks } from "./FooterClientLinks";

const FooterSSR = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="relative z-50 mt-4 bg-[#072B45] text-slate-300">
      {/* Quote CTA band */}
      <div className="bg-gradient-to-r from-[#0A3D62] via-[#0C4A75] to-[#0A3D62] border-b border-white/10">
        <div className="container mx-auto px-4 sm:px-6 py-6 sm:py-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-orange-300">
              Bulk &amp; project requirements
            </p>
            <p className="footer-heading mt-1 text-xl sm:text-2xl font-bold leading-snug">
              Need tools for your team or project?
            </p>
            <p className="mt-1 text-sm text-slate-300">
              Share your product list and quantity. We reply with our best price, usually within 24 hours.
            </p>
          </div>
          <FooterCtaActions />
        </div>
      </div>

      {/* Main footer */}
      <div className="container mx-auto px-4 sm:px-6 pt-10 pb-6">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Brand + contact */}
          <div className="lg:col-span-4">
            <Link
              href="/"
              className="inline-flex rounded-xl bg-white px-3 py-2 shadow-sm"
              aria-label="Optima Connect home"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt="Optima Connect" width={200} height={64} className="h-11 w-auto" />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300">
              Industrial tools, test &amp; measurement instruments and soldering equipment from trusted brands,
              supplied with GST invoice across India.
            </p>

            <ul className="mt-5 space-y-3 text-sm">
              <li>
                <a
                  href={`tel:+${SUPPORT_PHONE_NUMBER}`}
                  className="group inline-flex items-center gap-3 text-slate-200 hover:text-white"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/5 ring-1 ring-white/10 group-hover:bg-white/10">
                    <Phone className="h-4 w-4 text-orange-300" aria-hidden="true" />
                  </span>
                  {SUPPORT_PHONE_FORMATTED}
                </a>
              </li>
              <li>
                <a
                  href="mailto:info@optimaconnect.in"
                  className="group inline-flex items-center gap-3 text-slate-200 hover:text-white"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/5 ring-1 ring-white/10 group-hover:bg-white/10">
                    <Mail className="h-4 w-4 text-orange-300" aria-hidden="true" />
                  </span>
                  <span dangerouslySetInnerHTML={{ __html: "<!--email_off-->info@optimaconnect.in<!--email_on-->" }} />
                </a>
              </li>
              <li className="flex items-start gap-3 text-slate-300">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/5 ring-1 ring-white/10">
                  <MapPin className="h-4 w-4 text-orange-300" aria-hidden="true" />
                </span>
                <address className="not-italic leading-relaxed">
                  Plot no. 11, Kharsa No. 921, New Karhera Colony,
                  <br />
                  Mohan Nagar, Ghaziabad, U.P. 201007
                </address>
              </li>
            </ul>
          </div>

          {/* Link columns */}
          <div className="lg:col-span-5">
            <FooterClientLinks />
          </div>

          {/* Newsletter + social */}
          <div className="lg:col-span-3">
            <div className="rounded-2xl bg-white/[0.04] p-5 ring-1 ring-white/10">
              <p className="footer-heading text-base font-semibold">Price updates</p>
              <p className="mt-1 text-sm text-slate-300">
                New arrivals and price drops by email. No spam.
              </p>
              <div className="mt-4">
                <FooterNewsletterForm />
              </div>
              <div className="mt-5 border-t border-white/10 pt-4">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Follow us</p>
                <FooterSocialLinks />
              </div>
            </div>
          </div>
        </div>

        {/* Buyer protection advisory */}
        <div className="mt-10 flex flex-col gap-3 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] p-4 text-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" aria-hidden="true" />
            <p className="leading-relaxed text-slate-300">
              <span className="font-semibold text-white">Buyer protection: </span>
              official quotes and invoices come only from{" "}
              <span
                className="font-medium text-white"
                dangerouslySetInnerHTML={{ __html: "<!--email_off-->@optimaconnect.in<!--email_on-->" }}
              />{" "}
              and <span className="font-medium text-white">{SUPPORT_PHONE_FORMATTED}</span>. We never ask for OTP,
              passwords or UPI PIN.
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 self-start rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-[11px] font-medium text-emerald-200 sm:self-auto">
            ✓ Verified B2B Store
          </span>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10 bg-[#05223A]">
        <div className="container mx-auto flex flex-col gap-2 px-4 py-4 text-xs text-slate-400 sm:px-6 md:flex-row md:items-center md:justify-between">
          <p>
            &copy; {year} Optima Connect Pvt. Ltd. All rights reserved.
          </p>
          <p className="text-slate-500">
            GSTIN: <span className="text-slate-300">09AAECO2485N1ZU</span>
            <span className="mx-2" aria-hidden="true">·</span>
            CIN: <span className="text-slate-300">U47912UP2023PTC193933</span>
          </p>
          <nav aria-label="Legal" className="flex gap-4">
            <Link href="/terms-of-use" prefetch={false} className="hover:text-white">
              Terms
            </Link>
            <Link href="/privacy-policy" prefetch={false} className="hover:text-white">
              Privacy
            </Link>
            <Link href="/faq" prefetch={false} className="hover:text-white">
              FAQs
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
};

export default FooterSSR;
