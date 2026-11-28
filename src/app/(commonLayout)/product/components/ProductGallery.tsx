"use client";

import React, { useState } from "react";
import Image from "next/image";
import { HiMagnifyingGlassPlus, HiMagnifyingGlassMinus, HiXMark } from "react-icons/hi2";
import { getOptimizedImageUrl } from "@/lib/utils/imageUrlHelper";
import { getProductAltText, getProductImageTitle } from "@/lib/utils/seoImageHelper";

interface ProductGalleryProps {
  productName: string;
  brand?: string;
  category?: string;
  allImages: string[];
  selectedImage: string;
  onSelectImage: (image: string) => void;
  productImages?: string[];
}

export const ProductGallery: React.FC<ProductGalleryProps> = ({
  productName,
  brand,
  category,
  allImages,
  selectedImage,
  onSelectImage,
  productImages = [],
}) => {
  const [showImageModal, setShowImageModal] = useState(false);
  const [isImageZoomed, setIsImageZoomed] = useState(false);
  const [failed, setFailed] = useState<Set<string>>(() => new Set());

  const mainAltText = getProductAltText({ name: productName, brand, category }, { context: 'details' });
  const mainTitleText = getProductImageTitle({ name: productName, brand, category }, { context: 'details' });

  return (
    <>
      <div className="flex flex-row gap-2.5 sm:gap-4 items-start w-full">
        {/* Main Product Image (Left) */}
        <div className="flex-1 min-w-0">
          <div className="relative w-full h-72 sm:h-96 md:h-[460px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs group flex items-center justify-center p-2">
            <Image
              src={selectedImage && !failed.has(selectedImage) ? getOptimizedImageUrl(selectedImage, "600") : "/placeholder-product.svg"}
              alt={mainAltText}
              title={mainTitleText}
              width={600}
              height={600}
              priority
              fetchPriority="high"
              quality={60}
              sizes="(max-width: 640px) 360px, (max-width: 1024px) 500px, 600px"
              className="w-full h-full object-contain transition-all duration-300 cursor-zoom-in"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                if (selectedImage && target.src !== selectedImage) {
                  target.src = selectedImage;
                  return;
                }
                // This image is broken: try another one that has not failed, else show the placeholder.
                const nowFailed = new Set(failed);
                if (selectedImage) nowFailed.add(selectedImage);
                setFailed(nowFailed);
                const nextImage = [...(allImages || []), ...(productImages || [])].find((img) => img && !nowFailed.has(img));
                if (nextImage) {
                  onSelectImage(nextImage);
                } else if (!target.src.endsWith("/placeholder-product.svg")) {
                  target.src = "/placeholder-product.svg";
                }
              }}
              onClick={() => setShowImageModal(true)}
            />
            <button
              onClick={() => setShowImageModal(true)}
              className="absolute top-3 right-3 w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center p-2.5 bg-white/90 hover:bg-white rounded-full shadow-xs border border-slate-200 text-slate-700 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
              aria-label="Zoom product image"
            >
              <HiMagnifyingGlassPlus className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Extra Images Column (Right) */}
        {allImages.length > 1 && (
          <div className="flex flex-col gap-2 sm:gap-2.5 overflow-y-auto max-h-72 sm:max-h-96 md:max-h-[460px] w-14 sm:w-20 shrink-0 pb-1 touch-pan-y overscroll-contain [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-200 hover:[&::-webkit-scrollbar-thumb]:bg-slate-300">
            {allImages.map((image, index) => {
              const thumbAlt = getProductAltText({ name: productName, brand, category }, { context: 'thumbnail', index });
              const thumbTitle = getProductImageTitle({ name: productName, brand, category }, { context: 'thumbnail', index });
              return (
                <button
                  key={index}
                  type="button"
                  onClick={() => onSelectImage(image)}
                  onMouseEnter={() => onSelectImage(image)}
                  className={`relative w-14 h-14 sm:w-20 sm:h-20 rounded-lg overflow-hidden border-2 transition-all duration-200 shrink-0 cursor-pointer bg-white p-1 flex items-center justify-center ${
                    selectedImage === image
                      ? "border-orange-600 ring-2 ring-orange-500/30 shadow-xs"
                      : "border-slate-200 hover:border-slate-400 opacity-80 hover:opacity-100"
                  }`}
                  aria-label={`View product image ${index + 1}`}
                >
                  <Image
                    src={getOptimizedImageUrl(image, "400")}
                    alt={thumbAlt}
                    title={thumbTitle}
                    width={72}
                    height={72}
                    loading="lazy"
                    fetchPriority="low"
                    quality={50}
                    className="w-full h-full object-contain"
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {showImageModal && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
          <div
            className={`relative max-w-4xl max-h-full ${isImageZoomed ? "overflow-auto" : "overflow-hidden"}`}
            onClick={() => setIsImageZoomed((prev) => !prev)}
          >
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowImageModal(false);
                setIsImageZoomed(false);
              }}
              className="absolute top-2 right-2 p-2 bg-black/60 border border-white/30 rounded-full text-white hover:bg-black/80 transition-colors z-20"
              aria-label="Close image preview"
            >
              <HiXMark className="w-6 h-6" />
            </button>
            <Image
              src={getOptimizedImageUrl(selectedImage, "1600") || selectedImage}
              alt={mainAltText}
              title={`${mainTitleText} (Enlarged Preview)`}
              width={800}
              height={600}
              className={`max-w-full max-h-full transition-transform duration-300 ${
                isImageZoomed ? "scale-[2] cursor-zoom-out" : "object-contain cursor-zoom-in"
              }`}
            />
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsImageZoomed((prev) => !prev);
            }}
            className="absolute bottom-4 right-4 p-2 bg-black/60 border border-white/30 rounded-full text-white hover:bg-black/80 transition-colors z-20"
            aria-label={isImageZoomed ? "Zoom out" : "Zoom in"}
          >
            {isImageZoomed ? (
              <HiMagnifyingGlassMinus className="w-6 h-6" />
            ) : (
              <HiMagnifyingGlassPlus className="w-6 h-6" />
            )}
          </button>
        </div>
      )}
    </>
  );
};

export default ProductGallery;
