import { Metadata } from "next";
import NotFoundContent from "./components/NotFoundContent";
import Header from "@/app/(commonLayout)/components/shared/Header";
import Footer from "@/app/(commonLayout)/components/shared/Footer";
import { BannerProvider } from "./components/banners/BannerProvider";

export const metadata: Metadata = {
  title: "Page Not Found | Optima Connect",
  description: "The page you're looking for doesn't exist or may have been moved.",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <BannerProvider initialBanners={{} as any}>
      <div id="app-root-shell" className="min-h-screen flex flex-col bg-[#F8FAFC]">
        <Header />
        <main className="flex-grow main-with-navbar bg-[#F8FAFC]" role="main">
          <NotFoundContent />
          <Footer />
        </main>
      </div>
    </BannerProvider>
  );
}
