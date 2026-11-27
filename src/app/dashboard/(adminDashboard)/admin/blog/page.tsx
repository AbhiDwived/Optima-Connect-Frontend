"use client";

import WithAuth from "@/lib/utils/withAuth";
import { AdminBlogPage } from "./AdminBlogPage";

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["admin"]}>
      <AdminBlogPage />
    </WithAuth>
  );
}
