import type { Metadata } from "next";
import "./globals.css";
import Script from "next/script";
import Providers from "@/app/lib/Providers";
import { IconSpriteDefs } from "./components/icons/WhatsAppIcon";
import LeadClickTracker from "./components/LeadClickTracker";
import NavigationTracker from "@/app/components/NavigationTracker";
import BuyerAccessGate from "@/app/components/BuyerAccessGate";
import DeferredClientComponents from "@/app/components/DeferredClientComponents";
import WebVitals from "@/app/components/WebVitals";
import OrganizationSchema from "@/app/components/seo/OrganizationSchema";
import WebsiteSchema from "@/app/components/seo/WebsiteSchema";

export const metadata: Metadata = {
  title: {
    default: "Optima Connect – India's Trusted Industrial Store",
    template: "%s | Optima Connect",
  },
  description:
    "Shop industrial tools, hardware, test instruments and safety equipment on Optima Connect. Genuine brands, GST invoices, and fast pan-India delivery.",
  keywords: [
    "Optima Connect",
    "industrial products online",
    "buy industrial tools India",
    "hardware store online",
    "multimeter",
    "digital multimeter",
    "vernier caliper",
    "digital vernier caliper",
    "soldering iron",
    "soldering iron kit",
    "clamp meter",
    "digital clamp meter",
    "testing and measuring instruments online India",
    "industrial tools online India",
    "safety equipment India",
    "industrial supplies store India",
    "utility products online",
    "B2B ecommerce India",
    "sell industrial products online",
    "online industrial supplies store",
  ],
  metadataBase: new URL(
    (process.env.NEXT_PUBLIC_SITE_URL || "https://www.optimaconnect.in").replace(/\/$/, "")
  ),
  openGraph: {
    title: "Optima Connect – India's Trusted Industrial & Utility Products Store",
    description:
      "Shop industrial tools, hardware, safety gear, and utility products from genuine brands. Enquire for the best price.",
    siteName: "Optima Connect",
    type: "website",
    locale: "en_IN",
    images: [
      {
        url: "https://www.optimaconnect.in/logo1.png",
        width: 1200,
        height: 630,
        alt: "Optima Connect Industrial Store",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Optima Connect – Industrial & Utility Products Store",
    description:
      "India's trusted platform for industrial tools, hardware, safety equipment, and utility products.",
    images: ["https://www.optimaconnect.in/logo1.png"],
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
  },
};

interface RootLayoutProps {
  children: React.ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#F85606" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="preconnect" href="https://d1byysqtn3kc9d.cloudfront.net" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://images.toolworld.in" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://industryguru.s3.ap-southeast-2.amazonaws.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://d1byysqtn3kc9d.cloudfront.net" />
        <link rel="dns-prefetch" href="https://images.toolworld.in" />
        <link rel="dns-prefetch" href="https://industryguru.s3.ap-southeast-2.amazonaws.com" />
      </head>
      <body suppressHydrationWarning>
        {process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ? (
        <Script
          id="gtm-analytics"
          strategy="lazyOnload"
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}

              function loadGTM() {
                if (window._gtmLoaded) return;
                window._gtmLoaded = true;
                gtag('js', new Date());
                gtag('config', '${process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID}');
                var s = document.createElement('script');
                s.async = true;
                s.src = 'https://www.googletagmanager.com/gtag/js?id=${process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID}';
                document.head.appendChild(s);
              }
              setTimeout(loadGTM, 6000);
              ['scroll', 'touchstart', 'mousemove', 'keydown'].forEach(function(evt) {
                window.addEventListener(evt, loadGTM, { once: true, passive: true });
              });
            `,
          }}
        />
        ) : null}
        <Providers>
          <OrganizationSchema />
          <WebsiteSchema />
          {children}
          <IconSpriteDefs />
          <NavigationTracker />
          <LeadClickTracker />
          <BuyerAccessGate />
          <DeferredClientComponents />
          <WebVitals />
        </Providers>
      </body>
    </html>
  );
}
