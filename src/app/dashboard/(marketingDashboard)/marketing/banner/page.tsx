"use client";

import WithAuth from "@/lib/utils/withAuth";
import { BannerManagementView } from "@/app/dashboard/(adminDashboard)/admin/banner/BannerManagementView";

export default function ProtectedPage() {
  return (
    <WithAuth requiredRoles={["marketing"]}>
      <BannerManagementView />
    </WithAuth>
  );
}
