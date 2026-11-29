import Link from "next/link";
import { Award, ChevronRight, Clock, FileText, Mail, MapPin, Package, Phone, ShieldCheck } from "lucide-react";
import { SUPPORT_PHONE_FORMATTED, SUPPORT_PHONE_NUMBER } from "@/lib/constants/contact";
import { FooterNewsletterForm, FooterSocialLinks } from "./FooterClientLinks";

const TRUST_ITEMS = [
  { title: "Genuine Brands", text: "Original products, brand warranty", Icon: Award },
  { title: "GST Invoice", text: "Claim input tax credit", Icon: FileText },
  { title: "Quote in 24 Hours", text: "Best price for your quantity", Icon: Clock },
  { title: "Bulk & Project Supply", text: "Volume pricing for businesses", Icon: Package },
];

const LINK_GROUPS = [
  {
    title: "Customer Service",
    links: [
      { label: "Request a Quote", href: "/request-quote" },
      { label: "Bulk Orders", href: "/bulk-order" },
      { label: "My Inquiries", href: "/my-inquiries" },
      { label: "FAQs", href: "/faq" },
      { label: "Terms of Use", href: "/terms-of-use" },
      { label: "Privacy Policy", href: "/privacy-policy" },
    ],
  },
  {
    title: "Quick Links",
    links: [
      { label: "All Products", href: "/products" },
      { label: "Categories", href: "/category" },
      { label: "Brands", href: "/brand" },
      { label: "Blog", href: "/blog" },
      { label: "About Us", href: "/about" },
      { label: "Contact Us", href: "/contact" },
    ],
  },
  {
    title: "Top Categories",
    links: [
      { label: "Electrical Testers", href: "/category/electrical-testers" },
      { label: "Measuring Instruments", href: "/category/measuring-instruments" },
      { label: "Soldering", href: "/category/soldering" },
      { label: "Hand Tools", href: "/category/hand-tools" },
      { label: "Power Tools", href: "/category/power-tools" },
    ],
    more: { label: "View all categories", href: "/category" },
  },
];

const ACCENT = "#F39C12";

const ColumnHeading = ({ children }: { children: React.ReactNode }) => (
  <>
    <h3 className="footer-heading text-[15px] font-semibold">{children}</h3>
    <span className="mt-2 block h-0.5 w-8 rounded" style={{ backgroundColor: ACCENT }} aria-hidden="true" />
  </>
);

const IconBox = ({ children }: { children: React.ReactNode }) => (
  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/5 text-[#F5B041] ring-1 ring-white/10">
    {children}
  </span>
);

const FooterSSR = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="relative z-50 mt-4 overflow-hidden bg-[#072F4D] text-slate-300">
      {/* subtle dot texture + glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: "radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-40 -top-40 h-96 w-96 rounded-full bg-[#F39C12]/10 blur-3xl"
        aria-hidden="true"
      />

      {/* Trust strip */}
      <div className="relative border-b border-white/10">
        <div className="container mx-auto px-4 sm:px-6">
          <ul className="grid grid-cols-2 gap-x-4 divide-white/10 lg:grid-cols-4 lg:gap-x-0 lg:divide-x">
            {TRUST_ITEMS.map(({ title, text, Icon }) => (
              <li key={title} className="flex items-center gap-3 py-5 lg:px-6 lg:first:pl-0">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F39C12]/15 text-[#F5B041] ring-1 ring-[#F39C12]/30">
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{title}</p>
                  <p className="text-xs text-slate-400">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Main */}
      <div className="container relative mx-auto px-4 pb-8 pt-12 sm:px-6">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Brand */}
          <div className="lg:col-span-3">
            <Link
              href="/"
              className="inline-flex rounded-2xl bg-white px-4 py-2.5 shadow-lg shadow-black/20"
              aria-label="Optima Connect home"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt="Optima Connect" width={200} height={64} className="h-11 w-auto" />
            </Link>
            <p className="mt-5 text-[15px] font-bold tracking-wide text-white">
              <span style={{ color: ACCENT }}>OPTIMA</span> CONNECT PVT. LTD.
            </p>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-slate-400">
              Industrial tools, test &amp; measurement instruments and soldering equipment for factories, labs and
              service teams.
            </p>
            <FooterSocialLinks />
          </div>

          {/* Link columns */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-6">
            {LINK_GROUPS.map((group) => (
              <div key={group.title}>
                <ColumnHeading>{group.title}</ColumnHeading>
                <ul className="mt-4 space-y-2.5 text-sm">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        prefetch={false}
                        className="group inline-flex items-center gap-1.5 text-slate-300 transition-colors hover:text-white"
                      >
                        <ChevronRight
                          className="h-3 w-3 shrink-0 text-[#F39C12] opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100"
                          aria-hidden="true"
                        />
                        {link.label}
                      </Link>
                    </li>
                  ))}
                  {group.more && (
                    <li>
                      <Link
                        href={group.more.href}
                        prefetch={false}
                        className="inline-flex items-center gap-1 font-semibold text-[#F5B041] hover:text-[#F8C471]"
                      >
                        {group.more.label} →
                      </Link>
                    </li>
                  )}
                </ul>
              </div>
            ))}
          </div>

          {/* Contact + newsletter */}
          <div className="md:col-span-2 lg:col-span-3">
            <ColumnHeading>Get in Touch</ColumnHeading>
            <ul className="mt-4 space-y-3 text-sm">
              <li>
                <a href={`tel:+${SUPPORT_PHONE_NUMBER}`} className="group flex items-center gap-3">
                  <IconBox>
                    <Phone className="h-4 w-4" aria-hidden="true" />
                  </IconBox>
                  <span>
                    <span className="block text-[11px] uppercase tracking-wider text-slate-500">Call / WhatsApp</span>
                    <span className="block font-semibold text-white group-hover:text-[#F5B041]">
                      {SUPPORT_PHONE_FORMATTED}
                    </span>
                  </span>
                </a>
              </li>
              <li>
                <a href="mailto:info@optimaconnect.in" className="group flex items-center gap-3">
                  <IconBox>
                    <Mail className="h-4 w-4" aria-hidden="true" />
                  </IconBox>
                  <span>
                    <span className="block text-[11px] uppercase tracking-wider text-slate-500">Email</span>
                    <span
                      className="block font-semibold text-white group-hover:text-[#F5B041]"
                      dangerouslySetInnerHTML={{ __html: "<!--email_off-->info@optimaconnect.in<!--email_on-->" }}
                    />
                  </span>
                </a>
              </li>
              <li className="flex items-start gap-3">
                <IconBox>
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                </IconBox>
                <span>
                  <span className="block text-[11px] uppercase tracking-wider text-slate-500">Address</span>
                  <address className="not-italic leading-relaxed text-slate-300">
                    Plot no. 11, Kharsa No. 921, New Karhera Colony, Mohan Nagar, Ghaziabad, U.P. 201007
                  </address>
                </span>
              </li>
            </ul>
            <div className="mt-5">
              <p className="mb-2 text-xs text-slate-400">Price updates &amp; new arrivals by email</p>
              <FooterNewsletterForm />
            </div>
          </div>
        </div>

        {/* Buyer protection advisory */}
        <div className="mt-10 flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3 text-xs">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-300">
              <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <p className="leading-relaxed text-slate-400">
              <span className="font-semibold text-white">Buyer Protection &amp; Official Payment Advisory: </span>
              official invoices &amp; communication come only from{" "}
              <span
                className="font-medium text-white"
                dangerouslySetInnerHTML={{ __html: "<!--email_off-->@optimaconnect.in<!--email_on-->" }}
              />{" "}
              and verified number <span className="font-medium text-white">{SUPPORT_PHONE_FORMATTED}</span>. We never
              ask for OTP, passwords or UPI PIN.
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center self-start rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-[11px] font-medium text-emerald-200 sm:self-auto">
            ✓ Verified B2B Store
          </span>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="relative border-t border-white/10 bg-black/20">
        <div className="container mx-auto flex flex-col gap-2 px-4 py-4 text-xs text-slate-400 sm:px-6 md:flex-row md:items-center md:justify-between">
          <p>&copy; {year} Optima Connect Pvt. Ltd. All rights reserved.</p>
          <p>
            GSTIN: <span className="text-slate-300">09AAECO2485N1ZU</span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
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
