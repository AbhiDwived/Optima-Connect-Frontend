"use client";

import Link from "next/link";
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import { logoutUser } from "@/app/lib/redux/features/authSlice";
import { handleUserLogout } from "@/app/lib/utils/logoutApi";
import { useRouter } from "next/navigation";
import {
  Home,
  Package,
  Store,
  UserPlus,
  LifeBuoy,
  Contact,
  HelpCircle,
  Truck,
  Undo2,
  BookText,
  FileText,
  CheckCircle,
  Menu,
  X,
  ChevronDown,
  LogIn,
  LogOut,
  UserCheck,
  LayoutDashboard,
  ShoppingCart,
  ClipboardList,
  PackageCheck,
  ShoppingBasket,
} from "lucide-react";

const navLinks = [
  { href: "/", icon: Home, label: "Home" },
  { href: "/products", icon: Package, label: "Products" },
  { href: "/blog", icon: BookText, label: "Blog" },
];

const serviceLinks = [
  { href: "/contact", icon: Contact, label: "Contact Us" },
  { href: "/faq", icon: HelpCircle, label: "FAQs" },
  { href: "/shipping-policy", icon: Truck, label: "Shipping Policy" },
  { href: "/return-policy", icon: Undo2, label: "Return & Refund Policy" },
];

const MobileMenu = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isServiceOpen, setIsServiceOpen] = useState(false);

  const dispatch = useDispatch();
  const router = useRouter();
  const user = useSelector((state: RootState) => state.auth.user);

  const close = () => setIsOpen(false);

  const handleLogout = () => {
    close();
    handleUserLogout(dispatch);
  };

  return (
    <div className="xl:hidden">
      <button className="text-white p-2.5 flex items-center justify-center min-w-[44px] min-h-[44px]" onClick={() => setIsOpen(true)} aria-label="Open menu">
        <Menu className="w-6 h-6" />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 bg-black/50 z-[59]" onClick={close} />
          <div className="fixed top-0 right-0 h-full w-[75vw] max-w-xs bg-[#0A3D62] z-[60] flex flex-col shadow-2xl transition-transform duration-300 translate-x-0">
            <div className="flex items-center justify-between px-4 py-3 bg-[#082f4a]">
              <span className="text-white font-bold text-base tracking-wide">Optima Connect</span>
              <button onClick={close} className="text-white/70 hover:text-white p-2.5 flex items-center justify-center min-w-[44px] min-h-[44px]" aria-label="Close">
                <X className="w-5 h-5" />
              </button>
            </div>

        {user ? (
          <div className="flex items-center gap-3 px-4 py-4 bg-[#0d4f7c] border-b border-[#0A3D62]">
            <div className="bg-gradient-to-br from-[#FFB457] to-[#FF705B] w-10 h-10 shrink-0 rounded-full flex items-center justify-center">
              <UserCheck className="w-5 h-5 text-black/80" />
            </div>
            <div className="min-w-0">
              <p className="text-white font-semibold text-sm truncate">
                {user.name || user.email}
              </p>
              <p className="text-white/60 text-xs capitalize">{user.role}</p>
            </div>
          </div>
        ) : (
          <div className="flex gap-2 px-4 py-4 bg-[#0d4f7c] border-b border-[#0A3D62]">
            <Link
              href="/login"
              onClick={close}
              prefetch={false}
              className="flex-1 flex items-center justify-center gap-2 bg-[#F39C12] hover:bg-[#e08e0b] text-white text-sm font-semibold py-2 rounded-lg transition"
            >
              <LogIn className="w-4 h-4" />
              Login
            </Link>
            <Link
              href="/register"
              onClick={close}
              prefetch={false}
              className="flex-1 flex items-center justify-center gap-2 border border-white/40 hover:bg-white/10 text-white text-sm font-semibold py-2 rounded-lg transition"
            >
              <UserPlus className="w-4 h-4" />
              Register
            </Link>
          </div>
        )}

        <div className="flex-1 overflow-y-auto flex flex-col text-white text-sm font-medium">

          <div className="px-3 pt-3 pb-1">
            <p className="text-white/60 text-xs uppercase tracking-widest px-2 mb-1">Navigation</p>
            {navLinks.map(({ href, icon: Icon, label }) => (
              <Link
                key={href}
                href={href}
                onClick={close}
                prefetch={href === "/" ? undefined : false}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/10 transition"
              >
                <Icon className="w-4 h-4 text-[#F39C12] shrink-0" />
                {label}
              </Link>
            ))}
          </div>

          <div className="px-3 pb-1">
            <button
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/10 transition text-left"
              onClick={() => setIsServiceOpen((p) => !p)}
            >
              <LifeBuoy className="w-4 h-4 text-[#F39C12] shrink-0" />
              <span className="flex-1">Customer Service</span>
              <ChevronDown className={`w-4 h-4 text-white/50 transition-transform ${isServiceOpen ? "rotate-180" : ""}`} />
            </button>

            {isServiceOpen && (
              <div className="ml-4 border-l border-white/10 pl-3 mt-1 space-y-0.5">
                {serviceLinks.map(({ href, icon: Icon, label }) => (
                  <Link
                    key={href}
                    href={href}
                    prefetch={false}
                    onClick={close}
                    className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-white/10 transition text-white/80 hover:text-white"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#F39C12] shrink-0" />
                    {label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {user && (
            <>
              <div className="mx-3 my-2 border-t border-white/10" />
              <div className="px-3 pb-1">
                <p className="text-white/60 text-xs uppercase tracking-widest px-2 mb-1">Account</p>

                <Link
                  href={user.role === "seller" ? "/seller/profile" : "/profile"}
                  prefetch={false}
                  onClick={close}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/10 transition"
                >
                  <UserCheck className="w-4 h-4 text-[#F39C12] shrink-0" />
                  Profile
                </Link>

                {(user.role === "admin" || user.role === "seller") && (
                  <Link
                    href={user.role === "admin" ? "/dashboard/admin" : "/dashboard/seller"}
                    prefetch={false}
                    onClick={close}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/10 transition"
                  >
                    <LayoutDashboard className="w-4 h-4 text-[#F39C12] shrink-0" />
                    Dashboard
                  </Link>
                )}

                {user.role === "user" && (
                  <>
                    <Link href="/products" prefetch={false} onClick={close} className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/10 transition">
                      <ShoppingBasket className="w-4 h-4 text-[#F39C12] shrink-0" />
                      Products
                    </Link>
                    <Link href="/cart" prefetch={false} onClick={close} className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/10 transition">
                      <ShoppingCart className="w-4 h-4 text-[#F39C12] shrink-0" />
                      Cart
                    </Link>
                    <Link href="/cart/checkout" prefetch={false} onClick={close} className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/10 transition">
                      <PackageCheck className="w-4 h-4 text-[#F39C12] shrink-0" />
                      Checkout
                    </Link>
                    <Link href="/order-history" prefetch={false} onClick={close} className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/10 transition">
                      <ClipboardList className="w-4 h-4 text-[#F39C12] shrink-0" />
                      Order History
                    </Link>
                  </>
                )}
              </div>
            </>
          )}
        </div>

        {user && (
          <div className="px-4 py-3 border-t border-white/10 bg-[#082f4a]">
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 bg-red-500/20 hover:bg-red-500/40 text-red-300 hover:text-white text-sm font-semibold py-2.5 rounded-lg transition"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        )}
      </div>
    </>
  )}
</div>
  );
};

export default MobileMenu;
