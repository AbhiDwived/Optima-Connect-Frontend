"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Award,
  Users,
  Wrench,
  ArrowRight,
  CheckCircle,
  Truck,
  RotateCcw,
  PhoneCall,
  BarChart,
  ShieldCheck,
  Zap,
  Search,
  FileText,
  Handshake,
  Package,
  Building2,
} from "lucide-react";
import { LazyMotion, domAnimation, m } from "framer-motion";
import {
  BreadcrumbSchema,
  FaqSchema,
  WebPageSchema,
} from "../../components/seo";

const PAGE_DESCRIPTION =
  "Optima Connect connects Indian MSMEs and enterprises with verified industrial suppliers—compare pricing, request bulk quotes, and order with confidence.";
const LAST_UPDATED = "2026-07-18";
const LAST_UPDATED_LABEL = "July 2026";

const steps = [
  {
    icon: <Search size={28} />,
    title: "Browse Categories",
    description: "Search tools, machinery, electrical items, and more across 80+ live industrial categories.",
    href: "/category",
    linkLabel: "View categories"
  },
  {
    icon: <FileText size={28} />,
    title: "Request a Quote",
    description: "Submit your bulk requirement and our sales team responds directly with pricing.",
    href: "/request-quote",
    linkLabel: "Request a quote"
  },
  {
    icon: <Handshake size={28} />,
    title: "Pick Your Brand",
    description: "Compare genuine brands side by side and choose the one that fits your job and budget.",
    href: "/brand",
    linkLabel: "Browse brands"
  },
  {
    icon: <Package size={28} />,
    title: "Order with Confidence",
    description: "Complete your purchase knowing every product is sold, invoiced and shipped by Optima Connect.",
    href: "/products",
    linkLabel: "Explore products"
  }
];

const features = [
  {
    icon: <ShieldCheck size={28} />,
    title: "One Trusted Supplier",
    description: "Every product is sold directly by Optima Connect Pvt. Ltd., so you always know who you're buying from.",
    href: "/products",
    linkLabel: "Browse products"
  },
  {
    icon: <BarChart size={28} />,
    title: "Transparent Pricing",
    description: "Clear listed prices with GST shown upfront, instead of chasing quotes over calls and emails.",
    href: "/products",
    linkLabel: "Compare products"
  },
  {
    icon: <Wrench size={28} />,
    title: "Wide Product Range",
    description: "From hand tools to heavy machinery and electrical essentials—sourced across categories built for industry.",
    href: "/category",
    linkLabel: "See all categories"
  },
  {
    icon: <Zap size={28} />,
    title: "Custom Bulk Quotes",
    description: "Need a large order? Submit your requirement once and get a direct quote from our team.",
    href: "/request-quote",
    linkLabel: "Request a bulk quote"
  },
  {
    icon: <Users size={28} />,
    title: "Dedicated Support",
    description: "Our team is here to help with sourcing questions, order issues, or platform guidance.",
    href: "/contact",
    linkLabel: "Contact our team"
  },
  {
    icon: <Award size={28} />,
    title: "Growing Brand Range",
    description: "We keep adding manufacturers and brands so you can source more of your requirement in one order.",
    href: "/brand",
    linkLabel: "See all brands"
  }
];

const highlights = [
  { icon: <CheckCircle size={32} />, title: "FAQs", subtitle: "Common questions answered", href: "/faq" },
  { icon: <Truck size={32} />, title: "Shipping Policy", subtitle: "Delivery timelines & terms", href: "/shipping-policy" },
  { icon: <RotateCcw size={32} />, title: "7-Day Return Policy", subtitle: "How returns work", href: "/return-policy" },
  { icon: <PhoneCall size={32} />, title: "Contact Support", subtitle: "We're here to help", href: "/contact" }
];

const faqs = [
  {
    question: "What is Optima Connect?",
    answer:
      "Optima Connect is an online industrial supplies store run by Optima Connect Pvt. Ltd. We sell industrial tools, test instruments, electrical items and other industrial essentials directly, so businesses can source from one supplier instead of managing multiple vendors."
  },
  {
    question: "How does buying on Optima Connect work?",
    answer:
      "Browse product categories, compare listings from genuine brands, and either purchase directly or submit a request for a custom bulk quote. Our team then responds with pricing and availability."
  },
  {
    question: "Is Optima Connect only for large companies?",
    answer:
      "No. The platform is built for MSMEs as well as larger enterprises—anyone sourcing industrial products in bulk or individually can use it."
  },
  {
    question: "Who ships my order?",
    answer:
      "Every order is packed and shipped by Optima Connect from Ghaziabad, with a GST invoice issued by Optima Connect Pvt. Ltd."
  }
];

export default function AboutPageClient() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2
      }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { duration: 0.5 }
    }
  };

  return (
    <LazyMotion features={domAnimation} strict>
      <div className="bg-slate-50 min-h-screen text-slate-800 overflow-x-hidden">
      <BreadcrumbSchema crumbs={[{ name: "Home", path: "/" }, { name: "About", path: "/about" }]} />
      <WebPageSchema
        path="/about"
        name="About Optima Connect"
        description={PAGE_DESCRIPTION}
        dateModified={LAST_UPDATED}
      />
      <FaqSchema faqs={faqs} />

      <section className="pt-8 pb-12 md:pt-10 md:pb-14">
        <div className="w-full mx-auto px-4 sm:px-6 lg:px-12 xl:px-16 2xl:px-24">
          <nav aria-label="Breadcrumb" className="text-sm text-slate-500 mb-3 text-left">
            <Link href="/" className="hover:text-accent-orange-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-orange-dark rounded">Home</Link>
            <span className="mx-2">/</span>
            <span className="text-navy-blue font-medium">About</span>
          </nav>

          <div className="mb-10">
            <p className="text-accent-orange-dark uppercase tracking-widest font-bold mb-2">About Optima Connect</p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-navy-blue mb-4 leading-tight">
              Simplifying <span className="text-accent-orange-dark">B2B Procurement</span><br />
              Across India
            </h1>

            <p className="text-lg sm:text-xl font-semibold text-navy-blue mb-4">
              Optima Connect is an online industrial supplies store where Indian businesses browse{" "}
              <Link href="/category" className="text-accent-orange-dark underline underline-offset-2">80+ live industrial categories</Link>
              , compare brands, and buy tools, machinery, and electrical essentials directly from us—all in one place.
            </p>

            <div className="text-lg text-slate-600 mb-3 space-y-3 text-justify">
              <p>
                At Optima Connect, we&apos;re building a simple and reliable way for businesses across India to source industrial products. We understand that procurement can often be time-consuming and complicated, especially when dealing with multiple suppliers and unclear pricing.
              </p>
              <p>
                That&apos;s why we are creating a centralized B2B platform where MSMEs and enterprises can easily{" "}
                <Link href="/category" className="text-accent-orange-dark font-semibold underline underline-offset-2">
                  explore product categories
                </Link>
                , compare brands, and purchase industrial essentials like precision instruments (bore gauges, calibrators, clamp meters), electrical testing equipment, cable management supplies, and drill machines—all in one place. India&apos;s{" "}
                <a
                  href="https://msme.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent-orange-dark font-semibold underline underline-offset-2"
                >
                  MSME sector
                </a>{" "}
                is the backbone of this demand, and we&apos;re building around its needs.
              </p>
              <p>
                As an early-stage startup, our focus is on making procurement smoother, more transparent, and efficient by stocking the right products and selling them directly. Every order on Optima Connect is{" "}
                <Link href="/products" className="text-accent-orange-dark font-semibold underline underline-offset-2">
                  sold, invoiced and shipped by us
                </Link>
                , so buyers can source with confidence.
              </p>
              <p>
                For example: a buyer in Chennai can find cable glands, crimping tools and electrical testing equipment across our 80+ live categories and get them shipped from our Ghaziabad warehouse, without a single phone call. It&apos;s part of a broader shift already underway across India&apos;s digital commerce landscape, supported by government-backed initiatives like the{" "}
                <a
                  href="https://www.ondc.org"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent-orange-dark font-semibold underline underline-offset-2"
                >
                  Open Network for Digital Commerce (ONDC)
                </a>
                .
              </p>
            </div>
            <p className="text-xs text-slate-600 mb-4">Last updated: {LAST_UPDATED_LABEL}</p>
            <div className="w-20 h-1 bg-accent-orange rounded-full"></div>
          </div>
          <div className="flex flex-col lg:flex-row items-center gap-8 lg:gap-10">
            <m.div
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="lg:w-1/2 relative"
            >
              <div className="rounded-2xl overflow-hidden glass-card p-2">
                <Image
                  className="w-full h-[500px] object-cover rounded-xl"
                  src="/images/about/tooling.png"
                  alt="Optima Connect - Industrial Tooling, Machinery and Hardware Store"
                  title="Optima Connect - Industrial Tooling, Machinery and Hardware Store"
                  width={800}
                  height={500}
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>
              <m.div
                animate={{ y: [0, -10, 0] }}
                transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                className="absolute -top-4 -right-2 sm:-top-6 sm:-right-6 bg-accent-orange p-4 sm:p-8 rounded-2xl shadow-2xl text-white text-center max-w-[110px] sm:max-w-none"
              >
                <p className="text-3xl sm:text-5xl font-bold leading-none">2023</p>
                <p className="font-semibold text-xs sm:text-sm">Year Founded</p>
              </m.div>
            </m.div>

            <m.div
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="lg:w-1/2"
            >
              <h2 className="text-2xl font-bold text-navy-blue mb-4">Our Vision &amp; Mission</h2>
              <div className="space-y-6">
                <div className="flex gap-4 group">
                  <div className="flex-shrink-0 w-12 h-12 bg-accent-orange text-white flex items-center justify-center rounded-lg shadow-lg group-hover:scale-110 transition-transform">
                    <span className="text-xl font-bold italic">01</span>
                  </div>
                  <div>
                    <h3 className="text-xl font-bold mb-2">Our Vision</h3>
                    <p className="text-slate-600 leading-relaxed">
                      Our vision is to make industrial procurement in India simple, transparent, and accessible for every business.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4 group">
                  <div className="flex-shrink-0 w-12 h-12 bg-navy-blue text-white flex items-center justify-center rounded-lg shadow-lg group-hover:scale-110 transition-transform">
                    <span className="text-xl font-bold italic">02</span>
                  </div>
                  <div>
                    <h3 className="text-xl font-bold mb-2">Our Mission</h3>
                    <p className="text-slate-600 leading-relaxed">
                      Our mission is to build a platform that helps businesses easily find the right products, buy from a supplier they can trust, and make better purchasing decisions—saving both time and cost in the process.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-4">
                  <Link
                    href="/products"
                    className="inline-flex items-center gap-2 bg-accent-orange hover:bg-orange-600 text-white px-8 py-4 rounded-full font-bold shadow-xl hover:shadow-2xl transition-all hover:-translate-y-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-blue"
                  >
                    Explore Products <ArrowRight size={20} />
                  </Link>
                </div>
              </div>
            </m.div>
          </div>
        </div>
      </section>

      <section className="py-6 bg-navy-blue">
        <div className="w-full mx-auto px-4 sm:px-6 lg:px-12 xl:px-16 2xl:px-24 flex flex-col md:flex-row items-center justify-center gap-3 text-center text-white/90">
          <Building2 size={22} className="text-accent-orange" />
          <p className="text-sm md:text-base">
            Optima Connect is operated by <span className="font-semibold text-white">Optima Connect Pvt. Ltd.</span>,
            a registered private limited company (CIN: U47912UP2023PTC193933, GSTIN: 09AAECO2485N1ZU) based in Ghaziabad, Uttar Pradesh.{" "}
            <Link href="/contact" className="text-accent-orange font-semibold hover:underline">
              Get in touch with our team
            </Link>
            .
          </p>
        </div>
      </section>

      <section className="py-14 md:py-16 bg-white">
        <div className="w-full mx-auto px-4 sm:px-6 lg:px-12 xl:px-16 2xl:px-24 text-center mb-10">
          <p className="text-accent-orange-dark uppercase tracking-widest font-bold mb-2">The Process</p>
          <h2 className="text-3xl lg:text-4xl font-bold text-navy-blue mb-3">How Optima Connect Works</h2>
          <p className="text-slate-600 max-w-none">
            Four steps take you from browsing to a completed order, whether you need one item or a bulk quote.
          </p>
          <div className="w-20 h-1 bg-accent-orange mx-auto rounded-full mt-4"></div>
        </div>

        <m.ol
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="w-full mx-auto px-4 sm:px-6 lg:px-12 xl:px-16 2xl:px-24 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 list-none"
        >
          {steps.map((step, index) => (
            <m.li key={index} variants={itemVariants} className="relative text-center px-4">
              <div className="w-16 h-16 mx-auto bg-slate-50 text-accent-orange-dark flex items-center justify-center rounded-2xl mb-5 shadow-md border border-slate-100">
                {step.icon}
              </div>
              <h3 className="text-lg font-bold mb-2 text-navy-blue">{step.title}</h3>
              <p className="text-slate-600 leading-relaxed text-sm mb-3">{step.description}</p>
              <Link
                href={step.href}
                className="inline-flex items-center gap-1 text-accent-orange-dark font-semibold text-sm hover:underline"
              >
                {step.linkLabel} <ArrowRight size={14} />
              </Link>
            </m.li>
          ))}
        </m.ol>
      </section>

      <section className="py-14 md:py-16 bg-slate-100">
        <div className="w-full mx-auto px-4 sm:px-6 lg:px-12 xl:px-16 2xl:px-24 text-center mb-10">
          <p className="text-accent-orange-dark uppercase tracking-widest font-bold mb-2">Our Promise</p>
          <h2 className="text-3xl lg:text-4xl font-bold text-navy-blue mb-3">Why Choose Us?</h2>
          <p className="text-slate-600 max-w-none">
            Six reasons B2B buyers use Optima Connect instead of sourcing through scattered calls and emails.
          </p>
          <div className="w-20 h-1 bg-accent-orange mx-auto rounded-full mt-4"></div>
        </div>

        <m.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="w-full mx-auto px-4 sm:px-6 lg:px-12 xl:px-16 2xl:px-24 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {features.map((feature, index) => (
            <m.div
              key={index}
              variants={itemVariants}
              className="bg-white p-8 rounded-2xl shadow-md border border-slate-100 hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 flex flex-col"
            >
              <div className="w-14 h-14 bg-slate-50 text-accent-orange-dark flex items-center justify-center rounded-xl mb-6 shadow-inner">
                {feature.icon}
              </div>
              <h3 className="text-xl font-bold mb-3 text-navy-blue">{feature.title}</h3>
              <p className="text-slate-600 leading-relaxed mb-4 flex-1">{feature.description}</p>
              {feature.href && (
                <Link
                  href={feature.href}
                  className="inline-flex items-center gap-1 text-accent-orange-dark font-semibold text-sm hover:underline mt-auto"
                >
                  {feature.linkLabel} <ArrowRight size={14} />
                </Link>
              )}
            </m.div>
          ))}
        </m.div>
      </section>

      <section className="py-14 md:py-16 bg-white">
        <div className="w-full mx-auto px-4 sm:px-6 lg:px-12 xl:px-16 2xl:px-24">
          <div className="text-center mb-8">
            <p className="text-accent-orange-dark uppercase tracking-widest font-bold mb-2">FAQ</p>
            <h2 className="text-3xl lg:text-4xl font-bold text-navy-blue mb-3">Frequently Asked Questions</h2>
            <div className="w-20 h-1 bg-accent-orange mx-auto rounded-full"></div>
          </div>

          <div className="space-y-6">
            {faqs.map((faq, index) => (
              <div key={index} className="border-b border-slate-100 pb-6">
                <h3 className="text-lg font-bold text-navy-blue mb-2">{faq.question}</h3>
                <p className="text-slate-600 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-10 bg-slate-50">
        <div className="w-full mx-auto px-4 sm:px-6 lg:px-12 xl:px-16 2xl:px-24">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-navy-blue mb-2">Helpful Resources</h2>
            <p className="text-slate-600">Policies and support, one click away.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {highlights.map((item, index) => (
              <Link
                key={index}
                href={item.href}
                className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-orange-dark rounded-2xl"
              >
                <m.div
                  whileHover={{ scale: 1.05 }}
                  className="flex items-center gap-4 bg-white p-6 rounded-2xl border border-slate-100 h-full hover:border-accent-orange-dark/50 transition-colors"
                >
                  <div className="text-accent-orange-dark">
                    {item.icon}
                  </div>
                  <div>
                    <h3 className="font-bold text-navy-blue text-base">{item.title}</h3>
                    <p className="text-xs text-slate-500">{item.subtitle}</p>
                  </div>
                </m.div>
              </Link>
            ))}
          </div>
        </div>
      </section>
      </div>
    </LazyMotion>
  );
}
