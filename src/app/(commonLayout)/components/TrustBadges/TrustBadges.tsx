import { ShieldCheck, FileText, PackagePlus, Lock } from "lucide-react";
import { StaggerGrid, StaggerItem } from "../ui/StaggerGrid";

const API_BASE_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;

async function getActiveProductCount(): Promise<number | null> {
  if (!API_BASE_URL) return null;
  try {
    const res = await fetch(`${API_BASE_URL}/product?limit=1`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    const json = await res.json();
    return typeof json?.meta?.total === "number" ? json.meta.total : null;
  } catch {
    return null;
  }
}

export default async function TrustBadges() {
  const productCount = await getActiveProductCount();

  const badges = [
    {
      icon: ShieldCheck,
      label: "Genuine Products",
      sub: "Checked before they list",
    },
    {
      icon: FileText,
      label: "GST-Compliant Invoicing",
      sub: "On every order",
    },
    {
      icon: PackagePlus,
      label: "Bulk Order & RFQ Support",
      sub: "Get pricing direct from our team",
    },
    {
      icon: Lock,
      label: "Secure Checkout",
      sub: "Trusted payment gateway",
    },
  ];

  return (
    <section className="w-full py-4 sm:py-8 px-2 sm:px-4">
      <div className="w-full">
        {productCount !== null && (
          <p className="text-center text-xs sm:text-sm text-gray-600 mb-3">
            {productCount.toLocaleString("en-IN")}+ active products from genuine brands
          </p>
        )}
        <StaggerGrid className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {badges.map(({ icon: Icon, label, sub }) => (
            <StaggerItem key={label}>
              <div className="flex flex-col items-center text-center gap-1.5 bg-white border rounded-lg p-3 sm:p-4 h-full">
                <Icon className="w-6 h-6 sm:w-7 sm:h-7 text-accent-orange-dark" strokeWidth={1.75} />
                <span className="text-xs sm:text-sm font-semibold text-gray-900">{label}</span>
                <span className="text-[10px] sm:text-xs text-gray-600">{sub}</span>
              </div>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </div>
    </section>
  );
}
