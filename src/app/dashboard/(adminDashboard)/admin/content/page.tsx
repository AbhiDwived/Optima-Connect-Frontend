"use client";

import WithAuth from "@/lib/utils/withAuth";
import { ContentPage } from "@/app/dashboard/(marketingDashboard)/marketing/content/ContentManagement";

export default function AdminContentPage() {
  return (
    <WithAuth requiredRoles={["admin", "marketing"]}>
      <ContentPage />
    </WithAuth>
  );
}
