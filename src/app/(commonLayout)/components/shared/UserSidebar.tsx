"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { User, Package, MapPin, CreditCard, Gift, Heart, Bell, Star, LogOut, Building, MessageSquare, X } from "lucide-react";
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import { logoutUser } from "@/app/lib/redux/features/authSlice";
import { handleUserLogout } from "@/app/lib/utils/logoutApi";

interface UserSidebarProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  selectedSection?: string;
  setSelectedSection?: (section: string) => void;
}

const UserSidebar = ({ isOpen, setIsOpen, selectedSection, setSelectedSection }: UserSidebarProps) => {
  const pathname = usePathname();
  const router = useRouter();
  const user = useSelector((state: RootState) => state.auth.user);
  const dispatch = useDispatch();

  const menuItems = [
    { id: "orders", label: "MY ORDERS", icon: Package, href: "/order-history" },
    { id: "inquiries", label: "Bulk Inquiries", icon: MessageSquare, section: "MY STUFF" },
    { id: "profile", label: "Profile Information", icon: User, section: "ACCOUNT SETTINGS" },
    { id: "gst", label: "GST Information", icon: Building, section: "ACCOUNT SETTINGS" },
    { id: "addresses", label: "Manage Addresses", icon: MapPin, href: "/profile/addresses", section: "ACCOUNT SETTINGS" },
    { id: "cards", label: "Saved Cards", icon: CreditCard, section: "PAYMENTS" },
    { id: "coupons", label: "My Coupons", icon: Gift, section: "MY STUFF" },
    { id: "reviews", label: "My Reviews & Ratings", icon: Star, section: "MY STUFF" },
    { id: "notifications", label: "All Notifications", icon: Bell, section: "MY STUFF" },
    { id: "wishlist", label: "My Wishlist", icon: Heart, section: "MY STUFF" },
  ];

  const linkStyle = (href: string) =>
    `flex items-center px-3 py-2 text-sm text-[#0A3D62] hover:bg-[#F6550C]/10 rounded-md transition-colors ${
      pathname === href ? "bg-[#F6550C]/10 text-[#F6550C]" : ""
    }`;

  return (
    <>
      <div
        className={`fixed inset-0 bg-black/30 z-20 transition-opacity duration-300 lg:hidden ${
          isOpen ? "opacity-100 visible" : "opacity-0 invisible"
        }`}
        onClick={() => setIsOpen(false)}
      />

      <div className={`${
        isOpen 
          ? 'fixed inset-y-0 left-0 w-80 bg-white shadow-xl p-4 z-50 overflow-y-auto border-r border-gray-200' 
          : 'hidden'
      } lg:block lg:relative lg:w-64 lg:bg-white lg:rounded-lg lg:shadow-sm lg:p-4 lg:z-auto lg:border lg:border-gray-200`}>
        
        <div className="mb-6 hidden lg:block">
          <div className="flex items-center mb-2">
            <div className="w-12 h-12 bg-gradient-to-br from-[#F6550C] to-[#EA580C] rounded-full flex items-center justify-center mr-3">
              <User className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Hello,</p>
              <p className="font-semibold text-[#0A3D62]">{user?.name}</p>
            </div>
          </div>
        </div>

        <div className="lg:hidden flex justify-end mb-4">
          <button
            onClick={() => setIsOpen(false)}
            aria-label="Close menu"
            className="p-2 hover:bg-[#F6550C]/10 rounded-md text-[#0A3D62]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="space-y-1">
          {menuItems.map((item, index) => {
            const prevItem = menuItems[index - 1];
            const showSectionHeader = item.section && (!prevItem || prevItem.section !== item.section);
            
            return (
              <div key={item.id}>
                {showSectionHeader && (
                  <div className="pt-4 pb-2">
                    <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      {item.section}
                    </h3>
                  </div>
                )}
                {item.href ? (
                  <Link
                    href={item.href}
                    className={linkStyle(item.href)}
                    onClick={() => setIsOpen(false)}
                  >
                    <item.icon className="w-4 h-4 mr-3 text-[#F6550C]" />
                    {item.label}
                  </Link>
                ) : (
                  <button
                    onClick={() => {
                      if (setSelectedSection) {
                        setSelectedSection(item.id);
                      } else {
                        router.push(`/profile?tab=${item.id}`);
                      }
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center px-3 py-2 text-sm rounded-md transition-colors ${
                      selectedSection === item.id
                        ? "bg-[#F6550C]/10 text-[#F6550C] border-r-2 border-[#F6550C]"
                        : "text-[#0A3D62] hover:bg-[#F6550C]/10"
                    }`}
                  >
                    <item.icon className="w-4 h-4 mr-3 text-[#F6550C]" />
                    {item.label}
                  </button>
                )}
              </div>
            );
          })}
          
          <div className="pt-4">
            <button
              onClick={() => {
                handleUserLogout(dispatch);
              }}
              className="flex items-center px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-md transition-colors w-full"
            >
              <LogOut className="w-4 h-4 mr-3 text-red-600" />
              Logout
            </button>
          </div>
        </nav>
      </div>
    </>
  );
};

export default UserSidebar;