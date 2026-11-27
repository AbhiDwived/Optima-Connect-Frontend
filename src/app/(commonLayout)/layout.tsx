import Header from "@/app/(commonLayout)/components/shared/Header";
import Footer from "@/app/(commonLayout)/components/shared/Footer";
import type { Metadata } from "next";
import { BannerProvider } from "../components/banners/BannerProvider";
import OptimizedBannerManager from "../components/banners/OptimizedBannerManager";
import { BannerType } from "../components/banners/types";
import FloatingIcons from "./components/ui/FloatingIcons";
import { getActiveBannersByType } from "../components/banners/banner.server";

export const metadata: Metadata = {
  title: {
    absolute:
      "Optima Connect – India's Trusted Industrial & Utility Products Store",
  },
  description:
    "Optima Connect is India's trusted online store for industrial tools, hardware, safety equipment, utility products, and home essentials. Shop genuine brands with fast delivery, secure payments, and easy returns.",

  keywords: [
    "Optima Connect",
    "industrial products online India",
    "buy industrial tools India",
    "hardware store online",
    "safety equipment India",
    "utility products store",
    "industrial supplies store India",
    "B2B ecommerce India",
    "industrial supplies online",
    "trusted industrial supplier India",
  ],

  openGraph: {
    title: "Optima Connect – India's Trusted Industrial & Utility Products Store",
    description:
      "Shop industrial tools, hardware, safety gear, and utility products from genuine brands on Optima Connect. Fast delivery across India, secure payments, and easy returns.",
    siteName: "Optima Connect",
    images: [
      {
        url: "https://www.optimaconnect.in/logo1.png",
        width: 800,
        height: 800,
        alt: "Optima Connect – Industrial Products Store India",
      },
    ],
    type: "website",
    locale: "en_IN",
  },

  twitter: {
    card: "summary_large_image",
    title: "Optima Connect – Industrial & Utility Products Store",
    description:
      "India's trusted platform for industrial tools, hardware, safety equipment, and utility products. Buy genuine brands with fast delivery nationwide.",
    images: [
      "https://www.optimaconnect.in/logo1.png",
    ],
    creator: "@Optima Connect",
  },
};

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default async function DashboardLayout({ children }: DashboardLayoutProps) {
  const initialBanners = await getActiveBannersByType();
  const hasAnnouncement = true;
  const hasFooterBanner = (initialBanners[BannerType.FOOTER]?.length || 0) > 0;
  const hasPopupBanner = (initialBanners[BannerType.POPUP]?.length || 0) > 0;

  return (
    <BannerProvider initialBanners={initialBanners}>
      <div
        id="app-root-shell"
        className="min-h-screen flex flex-col bg-[#F8FAFC]"
        style={
          hasAnnouncement
            ? ({ "--fixed-header-height": "calc(var(--navbar-height) + 27px)" } as React.CSSProperties)
            : undefined
        }
      >
        <Header />

        <main className="flex-grow main-with-navbar bg-[#F8FAFC]" role="main">
          {children}
          
          <div className="cv-auto">
            {hasFooterBanner && <OptimizedBannerManager type={BannerType.FOOTER} />}
            <Footer />
          </div>
        </main>
        
        <FloatingIcons />

        {hasPopupBanner && <OptimizedBannerManager type={BannerType.POPUP} />}
      </div>
    </BannerProvider>
  );
}
