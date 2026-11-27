"use client";

import { useEffect, useRef } from "react";

interface Props {
  children: React.ReactNode;
}

const FixedHeaderStack = ({ children }: Props) => {
  const stackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = stackRef.current;
    if (!el) return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        const height = entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height;
        if (height > 0) {
          document.documentElement.style.setProperty("--fixed-header-height", `${Math.round(height)}px`);
        }
      }
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <div ref={stackRef} className="fixed top-0 w-full z-50">
      {children}
    </div>
  );
};

export default FixedHeaderStack;
