"use client";

import WithAuth from "@/lib/utils/withAuth";
import { ContentPage } from "./ContentManagement";

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["marketing", "admin"]}>
      <ContentPage />
    </WithAuth>
  );
}
