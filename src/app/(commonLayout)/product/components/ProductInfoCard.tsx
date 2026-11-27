"use client";

import React, { useState } from "react";
import Link from "next/link";
import { slugify } from "@/lib/utils/slug";

interface ProductInfoCardProps {
  description?: React.ReactNode;
  longDescription?: React.ReactNode;
  brand?: string | null;
  materials?: string | React.ReactNode;
  warranty?: string | React.ReactNode;
  tags?: string[];
  addedBy?: string | null;
  sellerName?: string | null;
  type?: string;
  freeShipping?: boolean;
  weight?: number | React.ReactNode;
  dimensions?: string | React.ReactNode;
  returnPolicy?: string | React.ReactNode;
  packingStandard?: string | React.ReactNode;
}

export const ProductInfoCard: React.FC<ProductInfoCardProps> = ({
  description,
  longDescription,
  brand,
  materials,
  warranty,
  tags = [],
  addedBy,
  sellerName,
  type,
  freeShipping,
  weight,
  dimensions,
  returnPolicy,
  packingStandard,
}) => {
  const [showFullDescription, setShowFullDescription] = useState(false);

  // Prioritize longDescription, falling back to description
  const targetDesc = longDescription || description;
  const isStringDesc = typeof targetDesc === "string";
  const cleanedDesc = React.useMemo(() => {
    if (!isStringDesc) return targetDesc;
    return (targetDesc as string).replace(/[\u200e\u200f]/g, "").trim();
  }, [targetDesc, isStringDesc]);

  const longDesc = typeof cleanedDesc === "string" ? cleanedDesc : "";
  const isLong = typeof cleanedDesc === "string" && longDesc.length > 350;
  const displayDesc =
    typeof cleanedDesc === "string"
      ? showFullDescription || !isLong
        ? longDesc
        : `${longDesc.slice(0, 350)}...`
      : cleanedDesc;

  return (
    <div className="mt-6 space-y-4">
      <div className="bg-white border border-gray-300 rounded-lg p-4 shadow-sm">
        <h2 className="text-lg font-bold text-gray-900 mb-4 border-b border-gray-200 pb-2">
          Product Information
        </h2>
        <div className="space-y-3">
          {targetDesc && (
            <div className="mb-4 pb-3 border-b border-gray-200">
              <span className="font-semibold">
                {longDescription ? "Long Description:" : "Description:"}
              </span>
              <div className="text-base text-gray-600 leading-relaxed whitespace-pre-wrap break-words mt-1">
                {displayDesc}
              </div>
              {isLong && (
                <button
                  type="button"
                  onClick={() => setShowFullDescription((prev) => !prev)}
                  className="mt-2 text-sm font-medium text-blue-600 hover:text-blue-800 hover:underline focus:outline-none inline-flex items-center min-h-[44px] py-2 gap-1 cursor-pointer"
                >
                  {showFullDescription ? "See less ▲" : "See more ▼"}
                </button>
              )}
            </div>
          )}

          {brand && typeof brand === "string" && brand.trim() !== "" && (
            <div className="flex gap-2 items-center">
              <span className="font-semibold">Brand:</span>
              <Link
                href={`/brand/${slugify(brand)}`}
                prefetch={false}
                className="text-accent-orange-dark hover:underline font-medium inline-flex items-center min-h-[44px] py-1"
                title={`View all products from ${brand}`}
              >
                {brand}
              </Link>
            </div>
          )}

          {materials && (
            <div className="flex gap-2">
              <span className="font-semibold">Materials:</span>
              <span>{materials}</span>
            </div>
          )}

          {warranty && (
            <div className="flex gap-2">
              <span className="font-semibold">Warranty:</span>
              <span>{warranty}</span>
            </div>
          )}

          {Array.isArray(tags) && tags.some((tag) => typeof tag === "string" && tag.trim() !== "") && (
            <div className="flex gap-2">
              <span className="font-semibold">Tags:</span>
              <span>{tags.filter((tag) => typeof tag === "string" && tag.trim() !== "").join(", ")}</span>
            </div>
          )}

          {(addedBy || sellerName) && (
            <div className="flex gap-2">
              <span className="font-semibold">Seller:</span>
              <span>{addedBy || sellerName}</span>
            </div>
          )}
        </div>
      </div>

      {type !== "affiliate" &&
        (freeShipping || (weight && weight !== 0) || dimensions || returnPolicy || packingStandard) && (
          <div className="bg-blue-50/70 p-4 border border-blue-200/80 rounded-xl">
            <h2 className="text-base font-bold text-slate-800 mb-3 flex items-center gap-1.5">
              <span>🚚</span> Shipping & Returns
            </h2>
            <div className="space-y-2 text-sm">
              {freeShipping && (
                <div className="flex items-center gap-2 text-emerald-700 font-medium">
                  <span>✓ Free shipping on this item</span>
                </div>
              )}
              {Boolean(weight) && weight !== 0 && (
                <div className="flex gap-2 text-slate-700">
                  <span className="font-medium text-slate-900">Weight:</span>
                  <span>{typeof weight === "number" ? `${weight} grams` : weight}</span>
                </div>
              )}
              {dimensions && (
                <div className="flex gap-2 text-slate-700">
                  <span className="font-medium text-slate-900">Dimensions:</span>
                  <span>{dimensions}</span>
                </div>
              )}
              {returnPolicy && (
                <div className="flex gap-2 text-slate-700">
                  <span className="font-medium text-slate-900">Return Policy:</span>
                  <span>
                    {String(returnPolicy).trim() === "7"
                      ? "7 Days Return / Replacement"
                      : String(returnPolicy).toLowerCase().includes("day")
                      ? String(returnPolicy)
                      : `${returnPolicy} Days Return`}
                  </span>
                </div>
              )}
              {packingStandard && (
                <div className="flex gap-2 text-slate-700">
                  <span className="font-medium text-slate-900">Packing Standard:</span>
                  <span>{packingStandard}</span>
                </div>
              )}
            </div>
          </div>
        )}
    </div>
  );
};

export default ProductInfoCard;
