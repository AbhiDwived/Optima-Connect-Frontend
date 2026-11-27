import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Unauthorized Access",
  description: "You are not authorized to view this page.",
  robots: { index: false, follow: false },
};

export default function UnauthorizedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
