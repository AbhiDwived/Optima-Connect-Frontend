"use client";

import React, { useState } from 'react';
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "@/app/lib/redux/store";
import { logoutUser } from "@/app/lib/redux/features/authSlice";
import { useRouter } from "next/navigation";
import { User, Menu, X } from "lucide-react";
import Link from "next/link";
import AddressManager from '../../components/ui/AddressManager';
import UserSidebar from "@/app/(commonLayout)/components/shared/UserSidebar";

const AddressesPage = () => {
  const user = useSelector((state: RootState) => state.auth.user);
  const isInitialized = useSelector((state: RootState) => state.auth.isInitialized);
  const dispatch = useDispatch();
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  if (!isInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#F85606] mx-auto mb-2"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-800 mb-4">Please Login</h1>
          <Link href="/login" className="text-navy-600 hover:underline">
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="w-full px-4 py-6">
        <div className="lg:hidden mb-4">
          <div className="bg-white rounded-lg shadow-sm p-4 flex items-center justify-between border border-gray-200">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-gradient-to-br from-[#F85606] to-[#C24500] rounded-full flex items-center justify-center mr-3">
                <User className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Hello,</p>
                <p className="font-semibold text-[#0A3D62]">{user?.name}</p>
              </div>
            </div>
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
              className="p-2 hover:bg-[#F85606]/10 rounded-md text-[#0A3D62]"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <div className="flex gap-6">
          <UserSidebar 
            isOpen={isMobileMenuOpen} 
            setIsOpen={setIsMobileMenuOpen}
          />

          {isMobileMenuOpen && (
            <div 
              className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-40"
              onClick={() => setIsMobileMenuOpen(false)}
            />
          )}

          <div className="flex-1 bg-white rounded-lg shadow-sm p-4 lg:p-6 border border-gray-200">
            <h1 className="text-2xl font-semibold text-[#0A3D62] mb-6">Manage Addresses</h1>
            <AddressManager />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddressesPage;