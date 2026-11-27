"use client";

import WithAuth from "@/lib/utils/withAuth";
import SellerAnalyticsDashboard from "../components/SellerAnalyticsDashboard";

const AnalyticsPage = () => {
  return <SellerAnalyticsDashboard />;
};

export default function ProtectedAnalyticsPage() {
  return (
    <WithAuth requiredRoles={["seller"]}>
      <AnalyticsPage />
    </WithAuth>
  );
}