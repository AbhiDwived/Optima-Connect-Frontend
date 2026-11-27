"use client";

import WithAuth from "@/lib/utils/withAuth";
import { AdminBlogPage } from "@/app/dashboard/(adminDashboard)/admin/blog/AdminBlogPage";

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["marketing"]}>
      <AdminBlogPage />
    </WithAuth>
  );
}
