"use client";

import WithAuth from "@/lib/utils/withAuth";
import { ContentPage } from "./components/ContentManagement";

export default function AdminContentPage() {
  return (
    <WithAuth requiredRoles={["admin"]}>
      <ContentPage />
    </WithAuth>
  );
}
