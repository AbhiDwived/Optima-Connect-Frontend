import "../../../globals-dashboard.css";
import ClientMarketingWrapper from "./ClientMarketingWrapper";

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col min-h-screen">
      <ClientMarketingWrapper>{children}</ClientMarketingWrapper>
    </div>
  );
}
