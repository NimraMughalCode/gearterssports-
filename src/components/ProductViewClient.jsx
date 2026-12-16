"use client";

import Link from "next/link";
import { useState, useRef, useMemo } from "react";
import {
  ZoomIn,
  ChevronLeft,
  ChevronRight,
  X,
  Check,
  ShieldCheck,
  MessageCircle,
} from "lucide-react";

const ZOOM_SCALE = 2.6;
const LENS_FRACTION = 1 / ZOOM_SCALE; // ~38.46% width & height of main box

export default function ProductViewClient({ product }) {
  const allImages = useMemo(() => {
    const raw = [
      product.img_src,
      ...(Array.isArray(product.other_images) ? product.other_images : []),
    ].filter(Boolean);
    return Array.from(new Set(raw));
  }, [product.img_src, product.other_images]);

  const [activeImage, setActiveImage] = useState(allImages[0] || product.img_src);
  const [isZooming, setIsZooming] = useState(false);
  const [lensCenter, setLensCenter] = useState({ x: 0.5, y: 0.5 });
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const mainBoxRef = useRef(null);

  const productUrl = `https://www.gearterssports.com/products/${product.slug || product.id}`;
  const activeIndex = Math.max(0, allImages.indexOf(activeImage));

  const updateZoomPosition = (e) => {
    if (!mainBoxRef.current) return;
    const rect = mainBoxRef.current.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / Math.max(rect.width, 1);
    const ry = (e.clientY - rect.top) / Math.max(rect.height, 1);

    const half = LENS_FRACTION / 2;
    const clampedX = Math.min(Math.max(rx, half), 1 - half);
    const clampedY = Math.min(Math.max(ry, half), 1 - half);

    setLensCenter({ x: clampedX, y: clampedY });
  };

  const handleMouseEnterMain = (e) => {
    setIsZooming(true);
    updateZoomPosition(e);
  };

  const handleMouseLeaveMain = () => {
    setIsZooming(false);
  };

  const handlePrevImage = (e) => {
    e.stopPropagation();
    if (allImages.length <= 1) return;
    const prevIdx = (activeIndex - 1 + allImages.length) % allImages.length;
    setActiveImage(allImages[prevIdx]);
  };

  const handleNextImage = (e) => {
    e.stopPropagation();
    if (allImages.length <= 1) return;
    const nextIdx = (activeIndex + 1) % allImages.length;
    setActiveImage(allImages[nextIdx]);
  };

  // Lens top-left offsets in percentage
  const lensLeftPct = (lensCenter.x - LENS_FRACTION / 2) * 100;
  const lensTopPct = (lensCenter.y - LENS_FRACTION / 2) * 100;

  // Exact pan translation matching the clamped lens box
  const zoomTranslateX = (0.5 - lensCenter.x) * 100;
  const zoomTranslateY = (0.5 - lensCenter.y) * 100;

  return (
    <div className="min-h-screen dark:bg-black bg-transparent text-current px-4 md:px-10 py-8 transition-colors duration-300 font-sans">
      {/* Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="max-w-6xl mx-auto mb-6 flex items-center gap-2 text-xs md:text-sm text-[#78716C] dark:text-gray-400"
      >
        <Link href="/" className="hover:text-[#C67D00] dark:hover:text-[#FCA600] transition">
          Home
        </Link>
        <span>/</span>
        <Link
          href="/products"
          className="hover:text-[#C67D00] dark:hover:text-[#FCA600] transition"
        >
          Products
        </Link>
        {product.subcategory && (
          <>
            <span>/</span>
            <span className="capitalize">{product.subcategory}</span>
          </>
        )}
        <span>/</span>
        <span className="text-[#C67D00] dark:text-[#FCA600] font-semibold truncate max-w-[200px] md:max-w-none">
          {product.name}
        </span>
      </nav>

      {/* Main Product Card */}
      <div className="max-w-6xl mx-auto dark:bg-[#0f0f0f] bg-white rounded-3xl p-5 sm:p-8 md:p-10 flex flex-col lg:flex-row gap-8 lg:gap-12 shadow-xl border border-[#C67D00]/25 dark:border-[#FCA600]/20 relative">
        {/* LEFT COLUMN: Gallery + Interactive Hover Zoom */}
        <div
          className="w-full lg:w-[48%] select-none relative"
          onContextMenu={(e) => e.preventDefault()}
        >
          {/* Desktop Side-by-Side Layout: Optional Left Vertical Strip on Wide Cards + Main Stage */}
          <div className="relative">
            {/* Main Image Container with Amazon/Alibaba Lens Zoom */}
            <div
              ref={mainBoxRef}
              onMouseEnter={handleMouseEnterMain}
              onMouseMove={updateZoomPosition}
              onMouseLeave={handleMouseLeaveMain}
              onClick={() => setLightboxOpen(true)}
              className="relative w-full aspect-square rounded-2xl overflow-hidden bg-white border-2 border-[#C67D00]/40 dark:border-[#FCA600]/50 shadow-md cursor-crosshair group"
            >
              <img
                src={activeImage}
                alt={`${product.name} - Art No. ${product.article_no} by Gearters Sports`}
                draggable={false}
                className="w-full h-full object-contain pointer-events-none transition-opacity duration-200"
              />

              {/* Subtle Gearters Watermark */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <img
                  src="/logo-trans.png"
                  alt=""
                  aria-hidden="true"
                  className="w-full opacity-[0.09]"
                />
              </div>

              {/* Translucent Reticle Lens Box on Desktop Hover */}
              {isZooming && (
                <div
                  style={{
                    width: `${LENS_FRACTION * 100}%`,
                    height: `${LENS_FRACTION * 100}%`,
                    left: `${lensLeftPct}%`,
                    top: `${lensTopPct}%`,
                  }}
                  className="hidden lg:block absolute pointer-events-none border-2 border-[#FCA600] bg-[#FCA600]/15 backdrop-blur-[0.5px] shadow-[0_0_0_9999px_rgba(0,0,0,0.16)] transition-none z-20"
                />
              )}

              {/* Image Index Pill (Top Left) */}
              {allImages.length > 1 && (
                <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-sm text-white keep-white text-[10px] font-bold tracking-wider z-10 pointer-events-none">
                  {activeIndex + 1} / {allImages.length}
                </div>
              )}

              {/* Hover Zoom Hint Badge (Bottom Right) */}
              <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-sm text-white keep-white text-[10px] font-semibold flex items-center gap-1.5 z-10 pointer-events-none">
                <ZoomIn className="w-3.5 h-3.5 text-[#FCA600]" />
                <span className="hidden lg:inline">Hover to zoom &bull; Click to expand</span>
                <span className="lg:hidden">Tap to zoom</span>
              </div>

              {/* Quick Prev / Next Arrows */}
              {allImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrevImage}
                    aria-label="Previous product image"
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-[#FCA600] text-black shadow-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-20"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextImage}
                    aria-label="Next product image"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-[#FCA600] text-black shadow-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-20"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            {/* AMAZON / ALIBABA DESKTOP SIDE MAGNIFIER FLYOUT */}
            {isZooming && (
              <div
                aria-hidden="true"
                className="hidden lg:block absolute left-[calc(100%+1.75rem)] top-0 w-[108%] aspect-square rounded-2xl overflow-hidden bg-white border-2 border-[#FCA600] shadow-[0_25px_70px_-15px_rgba(0,0,0,0.45)] z-40 pointer-events-none"
              >
                <img
                  src={activeImage}
                  alt=""
                  draggable={false}
                  style={{
                    transform: `scale(${ZOOM_SCALE}) translate(${zoomTranslateX}%, ${zoomTranslateY}%)`,
                    transformOrigin: "center center",
                  }}
                  className="w-full h-full object-contain will-change-transform"
                />

                {/* Magnified Watermark Overlay */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <img
                    src="/logo-trans.png"
                    alt=""
                    className="w-4/5 opacity-[0.06]"
                  />
                </div>

                {/* Corner Zoom Badge */}
                <div className="absolute bottom-3 left-3 px-3 py-1 rounded-full bg-black/80 text-white keep-white text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <ZoomIn className="w-3.5 h-3.5 text-[#FCA600]" />
                  {ZOOM_SCALE}x Detail View
                </div>
              </div>
            )}
          </div>

          {/* Thumbnails Strip: Hovering OR Clicking updates Main Image instantly */}
          {allImages.length > 1 && (
            <div className="mt-4">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#78716C] dark:text-gray-400 font-semibold mb-2">
                Hover or click angle to preview ({allImages.length} photos)
              </p>
              <div className="flex gap-2.5 overflow-x-auto pb-2">
                {allImages.map((img, i) => {
                  const isActive = activeImage === img;
                  return (
                    <button
                      key={`${img}-${i}`}
                      type="button"
                      onMouseEnter={() => setActiveImage(img)}
                      onFocus={() => setActiveImage(img)}
                      onClick={() => setActiveImage(img)}
                      aria-label={`View image ${i + 1}`}
                      className={`flex-shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-white border-2 transition-all duration-200 cursor-pointer p-0.5 ${
                        isActive
                          ? "border-[#C67D00] dark:border-[#FCA600] ring-2 ring-[#FCA600]/30 shadow-md scale-[1.03]"
                          : "border-[#C67D00]/20 dark:border-gray-700 hover:border-[#FCA600]/70 opacity-80 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={img}
                        alt={`${product.name} angle ${i + 1}`}
                        draggable={false}
                        className="w-full h-full object-contain rounded-lg pointer-events-none"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Product Specifications & B2B CTA */}
        <div className="w-full lg:w-[52%] flex flex-col justify-center">
          <div className="flex flex-wrap items-center gap-2.5 mb-3">
            <span className="text-[#C67D00] dark:text-[#FCA600] text-xs font-bold tracking-wider uppercase bg-[#FCA600]/10 border border-[#FCA600]/30 px-3 py-1 rounded-full">
              Art No: {product.article_no}
            </span>
            {product.subcategory && (
              <span className="text-xs text-[#78716C] dark:text-gray-400 uppercase tracking-[0.18em] font-semibold">
                {product.subcategory}
              </span>
            )}
          </div>

          <h1 className="font-editorial font-bold text-3xl sm:text-4xl lg:text-5xl text-[#18181B] dark:text-white leading-[1.08]">
            {product.name}
          </h1>

          <div className="text-[#494540] dark:text-gray-300 text-sm sm:text-base mt-5 leading-relaxed space-y-3">
            <p>{product.description}</p>
          </div>

          {/* B2B Manufacturing Highlights */}
          <div className="mt-6 pt-5 border-t border-[#C67D00]/20 dark:border-gray-800 space-y-2.5">
            {[
              "OEM & Custom Private Labeling Available",
              "Worldwide Bulk Export & Custom Weight / Sizing",
              "Full-Grain Materials & Competition Durability",
            ].map((item) => (
              <p
                key={item}
                className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-[#494540] dark:text-gray-300"
              >
                <span className="w-5 h-5 rounded-full bg-[#FCA600]/15 text-[#C67D00] dark:text-[#FCA600] flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3" />
                </span>
                {item}
              </p>
            ))}
          </div>

          {/* CTA Actions */}
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => {
                const message = `Hello, I'm interested in ${product.name} (Article No: ${product.article_no}).\n\n${product.description}\n\nCheck it out here: ${productUrl}`;
                window.open(
                  `https://wa.me/923279988069?text=${encodeURIComponent(message)}`,
                  "_blank"
                );
              }}
              className="inline-flex items-center gap-2.5 bg-[#FCA600] hover:bg-[#E59500] text-black font-bold px-8 py-3.5 rounded-full transition-all duration-300 shadow-md hover:shadow-xl hover:-translate-y-0.5 cursor-pointer text-xs sm:text-sm uppercase tracking-wider"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Inquire on WhatsApp</span>
            </button>

            <div className="inline-flex items-center gap-2 text-xs text-[#78716C] dark:text-gray-400 font-medium">
              <ShieldCheck className="w-4 h-4 text-[#C67D00] dark:text-[#FCA600]" />
              Factory Direct Pricing
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Lightbox Modal (Click/Tap to Inspect Any Resolution) */}
      {lightboxOpen && (
        <div
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex flex-col items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close fullscreen zoom"
            className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/15 hover:bg-[#FCA600] hover:text-black text-white keep-white flex items-center justify-center transition z-50"
          >
            <X className="w-5 h-5" />
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl w-full aspect-square bg-white rounded-2xl overflow-hidden shadow-2xl border border-[#FCA600]/40"
          >
            <img
              src={activeImage}
              alt={product.name}
              draggable={false}
              className="w-full h-full object-contain"
            />

            {allImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={handlePrevImage}
                  aria-label="Previous image"
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/70 hover:bg-[#FCA600] hover:text-black text-white keep-white flex items-center justify-center transition"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={handleNextImage}
                  aria-label="Next image"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/70 hover:bg-[#FCA600] hover:text-black text-white keep-white flex items-center justify-center transition"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          {allImages.length > 1 && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="mt-4 flex gap-2.5 overflow-x-auto max-w-xl px-2"
            >
              {allImages.map((img, i) => (
                <button
                  key={`lb-${img}-${i}`}
                  type="button"
                  onMouseEnter={() => setActiveImage(img)}
                  onClick={() => setActiveImage(img)}
                  className={`w-16 h-16 rounded-xl overflow-hidden bg-white border-2 transition ${
                    activeImage === img ? "border-[#FCA600]" : "border-transparent opacity-60 hover:opacity-100"
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
