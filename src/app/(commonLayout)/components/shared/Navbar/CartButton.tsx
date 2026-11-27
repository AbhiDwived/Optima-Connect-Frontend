"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ShoppingBagIcon } from "@heroicons/react/24/solid"; 

const CartButton = () => {
  const [cartCount, setCartCount] = useState<number>(0);

  const updateCartCount = () => {
    const cartData = JSON.parse(localStorage.getItem("cart") || "[]");
    setCartCount(cartData.length);
  };

  useEffect(() => {
    updateCartCount(); 

    const handleCartUpdate = () => updateCartCount();
    window.addEventListener("cartUpdated", handleCartUpdate);

    return () => {
      window.removeEventListener("cartUpdated", handleCartUpdate);
    };
  }, []);

  return (
    <Link
      href="/cart"
      prefetch={false}
      className="relative group hidden sm:inline-flex items-center gap-2 bg-[#C24500] text-white px-4 py-2 min-h-[44px] rounded-full shadow-sm hover:bg-[#e55a00] transition font-semibold text-sm cursor-pointer"
      aria-label="Shopping Cart"
    >
      <ShoppingBagIcon className="h-5 w-5" />
      <span>Cart</span>
      {cartCount > 0 && (
        <span className="absolute -top-1.5 -right-1.5 bg-red-600 text-white text-xs font-bold px-2 py-0.5 rounded-full group-hover:scale-110 transition">
          {cartCount}
        </span>
      )}
    </Link>
  );
};

export default CartButton;
