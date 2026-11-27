"use client";

import dynamic from "next/dynamic";

const ToasterHost = dynamic(
  () => import("react-hot-toast").then((mod) => mod.Toaster),
  { ssr: false }
);

export default function DynamicToastHost() {
  return (
    <ToasterHost
      position="top-right"
      reverseOrder={false}
      gutter={10}
      containerStyle={{ top: 80, zIndex: 9999 }}
      toastOptions={{
        duration: 3500,
        style: {
          background: "#1f2937",
          color: "#ffffff",
          fontSize: "14px",
          borderRadius: "10px",
        },
      }}
    />
  );
}
