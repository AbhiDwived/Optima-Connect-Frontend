"use client";

import { useEffect, useState, useRef } from "react";

interface Props {
  children: React.ReactNode;
}

const ScrollHideNavbarWrapper = ({ children }: Props) => {
  const [showNavbar, setShowNavbar] = useState(true);
  const lastScrollY = useRef(0);
  const ticking = useRef(false);

  useEffect(() => {
    const handleScroll = () => {
      if (!ticking.current) {
        window.requestAnimationFrame(() => {
          const currentScrollY = window.scrollY;
          const diff = currentScrollY - lastScrollY.current;

          if (Math.abs(diff) > 10) {
            if (currentScrollY > lastScrollY.current && currentScrollY > 80) {
              setShowNavbar((prev) => (prev ? false : prev));
            } else {
              setShowNavbar((prev) => (!prev ? true : prev));
            }
            lastScrollY.current = currentScrollY;
          }
          ticking.current = false;
        });
        ticking.current = true;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div
      className={`transition-transform duration-300 ease-in-out ${showNavbar ? "translate-y-0" : "-translate-y-full"
        } fixed top-0 w-full z-50`}
    >
      {children}
    </div>
  );
};

export default ScrollHideNavbarWrapper;
