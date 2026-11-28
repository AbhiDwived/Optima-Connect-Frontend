import Link from "next/link";
import SearchBar from "./Navbar/SearchBar";
import UserProfile from "./Navbar/UserProfile";
import MobileMenu from "./Navbar/MobileMenu";
import CustomerServiceDropdown from "./Navbar/CustomerServiceDropdown";
import Image from "next/image";
import {
  Home,
  Package,
  Store,
  UserPlus,
  Headphones,
  Contact,
  HelpCircle,
  Truck,
  Undo2,
  BookText,
  FileText,
  CheckCircle,
  ChevronDown,
} from "lucide-react";

const navLinkClass =
  "relative flex items-center gap-1.5 text-white text-sm font-medium hover:text-white/90 transition-colors group";

const Navbar = () => {
  return (
    <header className="navbar-header bg-[#0A3D62] shadow-md relative flex items-stretch overflow-visible">
        <Link href="/" prefetch={false} className="navbar-logo-body">
          <Image
            src="/logo1.webp"
            alt="Optima Connect - India's Leading B2B & Industrial Store"
            title="Optima Connect - India's Leading B2B & Industrial Store"
            width={220}
            height={64}
            sizes="(max-width: 640px) 130px, 220px"
            className="navbar-logo-image"
            loading="eager"
            priority={false}
          />
          <svg
            className="navbar-logo-arc"
            viewBox="0 -5 37 74"
            preserveAspectRatio="xMaxYMid meet"
            aria-hidden="true"
          >
            <path
              d="M 0 0 A 32 32 0 0 1 0 64 L 0 69 A 37 37 0 0 0 0 -5 L 0 0 Z"
              fill="#ff6600"
            />
          </svg>
        </Link>

        <div className="w-full flex items-stretch h-full flex-1 min-w-0 px-2 sm:px-4 lg:pr-6">
          {/* Desktop: search bar centred in the free space between the logo and the links */}
          <div className="hidden lg:flex flex-1 items-center justify-center mx-4 min-w-0">
            <SearchBar />
          </div>

          <nav className="hidden xl:flex items-center gap-5 text-sm shrink-0">
            <Link href="/" prefetch={false} className={navLinkClass}>
              <Home className="w-4 h-4 shrink-0" strokeWidth={2} />
              <span>Home</span>
            </Link>

            <Link href="/products" prefetch={false} className={navLinkClass}>
              <Package className="w-4 h-4 shrink-0" strokeWidth={2} />
              <span>Products</span>
            </Link>



            <Link href="/blog" prefetch={false} className={navLinkClass}>
              <BookText className="w-4 h-4 shrink-0" strokeWidth={2} />
              <span>Blog</span>
            </Link>

            <CustomerServiceDropdown />
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 ml-auto xl:ml-6 pl-2 shrink-0">
            {/* Phones/tablets keep the search icon on the right */}
            <div className="lg:hidden">
              <SearchBar />
            </div>
            <UserProfile />
            <MobileMenu />
          </div>
        </div>
      </header>
  );
};

export default Navbar;
