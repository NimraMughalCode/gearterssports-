"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useSelector } from "react-redux";
import { ArrowRight, ArrowUpRight, Layers, Sparkles } from "lucide-react";
import { useStoreMode } from "@/context/StoreModeContext";
import { isProductShopReady } from "@/app/utils/storeConfig";
import MainSiteLink from "@/components/MainSiteLink";

/**
 * Renders a category or product image with a subtle fallback icon when no src is present.
 */
function MediaThumb({ src, alt, className = "" }) {
  if (!src) {
    return (
      <div
        className={`w-full h-full flex items-center justify-center bg-[#F4EFE6] dark:bg-[#181C26] text-[#78716C] dark:text-gray-400 ${className}`}
      >
        <Layers size={16} strokeWidth={1.5} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt || "Collection preview"}
      className={`w-full h-full ${className}`}
      loading="lazy"
    />
  );
}

/**
 * Normalize subcategory entries for a category into { id, title } objects.
 */
function getCategorySubList(cat) {
  if (!cat) return [];
  if (Array.isArray(cat.subcategories_data) && cat.subcategories_data.length > 0) {
    return cat.subcategories_data.map((s) => ({
      id: s.id,
      title: s.title,
    }));
  }
  if (Array.isArray(cat.subcategories)) {
    return cat.subcategories.map((title) => ({
      id: title,
      title,
    }));
  }
  return [];
}

export default function ProductsFlyout({ onClose, onMouseEnter, onMouseLeave }) {
  const { categories = [], loading: categoriesLoading } = useSelector(
    (state) => state.categories || {}
  );
  const { products: allProducts = [] } = useSelector((state) => state.products || {});
  const { isShopMode } = useStoreMode();

  const products = useMemo(
    () => (isShopMode ? allProducts.filter(isProductShopReady) : allProducts),
    [allProducts, isShopMode]
  );

  const [hoveredCatId, setHoveredCatId] = useState(null);
  const [hoveredSubTitle, setHoveredSubTitle] = useState(null);

  // Active category defaults to first loaded category until user hovers another
  const activeCategory = useMemo(() => {
    if (!categories || categories.length === 0) return null;
    return categories.find((c) => c.id === hoveredCatId) || categories[0];
  }, [categories, hoveredCatId]);

  // Subcategories belonging to the active category
  const activeSubCategories = useMemo(
    () => getCategorySubList(activeCategory),
    [activeCategory]
  );

  // Map subcategory title & ID -> product count for quick display
  const { countBySubId, countBySubTitle } = useMemo(() => {
    const byId = {};
    const byTitle = {};
    for (const prod of products) {
      if (prod.subcategory_id != null) {
        byId[prod.subcategory_id] = (byId[prod.subcategory_id] || 0) + 1;
      }
      const subName = (prod.subcategory || prod.subcategories?.title || "").trim().toLowerCase();
      if (subName) {
        byTitle[subName] = (byTitle[subName] || 0) + 1;
      }
    }
    return { countBySubId: byId, countBySubTitle: byTitle };
  }, [products]);

  const activeSub = useMemo(() => {
    if (!hoveredSubTitle) return null;
    return (
      activeSubCategories.find(
        (s) => s.title.toLowerCase() === hoveredSubTitle.toLowerCase()
      ) || null
    );
  }, [activeSubCategories, hoveredSubTitle]);

  // Curated spotlight products for the right-hand showcase column
  const showcaseProducts = useMemo(() => {
    if (!products || products.length === 0) return [];

    if (activeSub) {
      const targetLower = activeSub.title.toLowerCase();
      const subMatches = products.filter(
        (p) =>
          (typeof activeSub.id === "number" && p.subcategory_id === activeSub.id) ||
          (p.subcategory || "").trim().toLowerCase() === targetLower
      );
      if (subMatches.length > 0) return subMatches.slice(0, 2);
    }

    const subIdSet = new Set(
      activeSubCategories.map((s) => s.id).filter((id) => typeof id === "number")
    );
    const subTitleSet = new Set(
      activeSubCategories.map((s) => s.title.trim().toLowerCase())
    );

    const catMatches = products.filter(
      (p) =>
        (p.subcategory_id != null && subIdSet.has(p.subcategory_id)) ||
        subTitleSet.has((p.subcategory || "").trim().toLowerCase())
    );

    return (catMatches.length > 0 ? catMatches : products).slice(0, 2);
  }, [products, activeSubCategories, activeSub]);

  const heroPreviewImage =
    (activeSub && showcaseProducts[0]?.img_src) ||
    activeCategory?.img_src ||
    showcaseProducts[0]?.img_src ||
    null;

  const isSubHeroProductImage = Boolean(activeSub && showcaseProducts[0]?.img_src);

  return (
    <>
      {/* Subtle backdrop scrim below header for depth & click-outside dismissal */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className="absolute inset-x-0 top-full h-screen bg-black/25 backdrop-blur-[2px] z-40 transition-opacity duration-300"
      />

      {/* Flyout Wrapper with invisible top hover bridge */}
      <div
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        className="absolute top-full left-0 w-full z-50 pt-3 px-4 sm:px-6 pointer-events-auto"
      >
        <div className="max-w-7xl mx-auto bg-white/95 dark:bg-[#0D1017]/95 backdrop-blur-2xl border border-[#C67D00]/25 dark:border-[#FCA600]/25 rounded-3xl shadow-[0_24px_60px_-12px_rgba(198,125,0,0.18)] dark:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.85)] overflow-hidden animate-flyout-enter">
          {categoriesLoading && categories.length === 0 ? (
            <div className="grid grid-cols-12 divide-x divide-[#C67D00]/15 dark:divide-white/10 min-h-[360px]">
              <div className="col-span-3 p-6 space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div
                    key={i}
                    className="h-12 rounded-xl bg-[#F4EFE6] dark:bg-white/5 animate-pulse"
                  />
                ))}
              </div>
              <div className="col-span-5 p-7 space-y-4">
                <div className="h-7 w-48 rounded-lg bg-[#F4EFE6] dark:bg-white/5 animate-pulse" />
                <div className="grid grid-cols-2 gap-3 pt-2">
                  {[...Array(6)].map((_, i) => (
                    <div
                      key={i}
                      className="h-12 rounded-xl bg-[#F4EFE6] dark:bg-white/5 animate-pulse"
                    />
                  ))}
                </div>
              </div>
              <div className="col-span-4 p-6">
                <div className="h-52 rounded-2xl bg-[#F4EFE6] dark:bg-white/5 animate-pulse" />
              </div>
            </div>
          ) : categories.length === 0 ? (
            <div className="p-10 flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[0.28em] text-[#78716C] dark:text-gray-400 font-semibold">
                  Gearters Catalog
                </p>
                <h3 className="font-bold text-2xl text-[#18181B] dark:text-white mt-1">
                  Explore Complete Collection
                </h3>
              </div>
              <MainSiteLink
                href="/products"
                onClick={onClose}
                className="px-6 py-3 rounded-full bg-[#FCA600] text-black hover:bg-[#E59500] text-xs uppercase tracking-[0.18em] font-bold flex items-center gap-2 transition-all"
              >
                Browse All Products
                <ArrowRight size={14} />
              </MainSiteLink>
            </div>
          ) : (
            <div className="grid grid-cols-12 divide-x divide-[#C67D00]/15 dark:divide-white/10">
              {/* COLUMN 1: CATEGORIES */}
              <div className="col-span-4 lg:col-span-3 p-5 flex flex-col justify-between bg-[#FAF7F2]/80 dark:bg-[#0A0D13]/80">
                <div>
                  <div className="flex items-center justify-between px-2.5 mb-3">
                    <span className="text-[10px] uppercase tracking-[0.26em] text-[#78716C] dark:text-gray-400 font-bold">
                      01 / Categories
                    </span>
                    <span className="text-[10px] uppercase tracking-[0.18em] text-[#C67D00] dark:text-[#FCA600] font-semibold">
                      {categories.length} Lines
                    </span>
                  </div>

                  <div className="space-y-1 max-h-[310px] overflow-y-auto pr-1">
                    {categories.map((cat) => {
                      const isActive = activeCategory?.id === cat.id;
                      const subCount = getCategorySubList(cat).length;

                      return (
                        <MainSiteLink
                          key={cat.id}
                          href={`/categoryproducts?category=${encodeURIComponent(cat.title)}`}
                          onClick={onClose}
                          onMouseEnter={() => {
                            setHoveredCatId(cat.id);
                            setHoveredSubTitle(null);
                          }}
                          onFocus={() => {
                            setHoveredCatId(cat.id);
                            setHoveredSubTitle(null);
                          }}
                          className={`group flex items-center justify-between gap-3 p-2.5 rounded-2xl border transition-all duration-200 ${
                            isActive
                              ? "bg-white dark:bg-[#141822] border-[#FCA600]/60 shadow-sm"
                              : "border-transparent hover:bg-white/70 dark:hover:bg-[#141822]/60 hover:border-[#C67D00]/20"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="relative w-10 h-10 rounded-xl overflow-hidden shrink-0 border border-[#FCA600]/30 bg-white dark:bg-[#181C26]">
                              <MediaThumb
                                src={cat.img_src}
                                alt={cat.title}
                                className="object-cover transition-transform duration-500 group-hover:scale-110"
                              />
                            </div>
                            <div className="min-w-0">
                              <p
                                className={`font-bold text-sm leading-tight truncate transition-colors ${
                                  isActive
                                    ? "text-[#18181B] dark:text-white"
                                    : "text-[#494540] dark:text-gray-300 group-hover:text-[#18181B] dark:group-hover:text-white"
                                }`}
                              >
                                {cat.title}
                              </p>
                              <p className="text-[10px] uppercase tracking-[0.14em] text-[#78716C] dark:text-gray-400 mt-0.5 font-medium">
                                {subCount > 0 ? `${subCount} Specialties` : "Full Line"}
                              </p>
                            </div>
                          </div>

                          <ArrowRight
                            size={14}
                            className={`shrink-0 transition-all duration-200 ${
                              isActive
                                ? "text-[#FCA600] translate-x-0 opacity-100"
                                : "text-[#78716C] -translate-x-1 opacity-0 group-hover:opacity-100 group-hover:translate-x-0"
                            }`}
                          />
                        </MainSiteLink>
                      );
                    })}
                  </div>
                </div>

                {/* Left Column Footer: All Products CTA */}
                <div className="pt-4 mt-4 border-t border-[#C67D00]/15 dark:border-white/10">
                  <MainSiteLink
                    href="/products"
                    onClick={onClose}
                    className="group flex items-center justify-between w-full px-4 py-2.5 rounded-full bg-[#FCA600] text-black hover:bg-[#E59500] transition-all duration-300 shadow-sm"
                  >
                    <span className="text-[10px] uppercase tracking-[0.2em] font-bold">
                      All Products ({products.length})
                    </span>
                    <ArrowUpRight
                      size={14}
                      className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                  </MainSiteLink>
                </div>
              </div>

              {/* COLUMN 2: SUBCATEGORIES & SPECIALTIES */}
              <div className="col-span-4 lg:col-span-5 p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-end justify-between pb-4 mb-5 border-b border-[#C67D00]/15 dark:border-white/10">
                    <div>
                      <span className="text-[10px] uppercase tracking-[0.26em] text-[#78716C] dark:text-gray-400 font-bold block mb-1">
                        02 / Subcategories &amp; Gear
                      </span>
                      <h3 className="font-extrabold text-2xl lg:text-3xl text-[#18181B] dark:text-white leading-none tracking-tight">
                        {activeCategory?.title}
                      </h3>
                    </div>

                    {activeCategory && (
                      <MainSiteLink
                        href={`/categoryproducts?category=${encodeURIComponent(
                          activeCategory.title
                        )}`}
                        onClick={onClose}
                        className="group inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] font-bold text-[#C67D00] dark:text-[#FCA600] hover:underline pb-0.5"
                      >
                        Explore Line
                        <ArrowRight
                          size={12}
                          className="transition-transform duration-200 group-hover:translate-x-1"
                        />
                      </MainSiteLink>
                    )}
                  </div>

                  {activeSubCategories.length > 0 ? (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5 max-h-[250px] overflow-y-auto pr-1">
                      {activeSubCategories.map((sub) => {
                        const count =
                          (typeof sub.id === "number" ? countBySubId[sub.id] : 0) ||
                          countBySubTitle[sub.title.trim().toLowerCase()] ||
                          0;
                        const isSubHovered =
                          activeSub?.title.toLowerCase() === sub.title.toLowerCase();

                        return (
                          <MainSiteLink
                            key={sub.id}
                            href={`/categoryproducts?category=${encodeURIComponent(
                              activeCategory.title
                            )}&subcategory=${encodeURIComponent(sub.title)}`}
                            onClick={onClose}
                            onMouseEnter={() => setHoveredSubTitle(sub.title)}
                            onFocus={() => setHoveredSubTitle(sub.title)}
                            className={`group flex items-center justify-between px-3.5 py-3 rounded-xl border transition-all duration-200 ${
                              isSubHovered
                                ? "bg-[#F4EFE6] dark:bg-white/10 border-[#FCA600]/60 shadow-xs"
                                : "bg-[#FAF7F2]/70 dark:bg-white/[0.03] border-[#C67D00]/15 dark:border-white/10 hover:bg-[#F4EFE6] dark:hover:bg-white/10 hover:border-[#FCA600]/50"
                            }`}
                          >
                            <div className="min-w-0 pr-2">
                              <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#18181B] dark:text-white truncate group-hover:translate-x-0.5 transition-transform">
                                {sub.title}
                              </p>
                              <p className="text-[10px] uppercase tracking-[0.14em] text-[#78716C] dark:text-gray-400 mt-0.5">
                                {count > 0 ? `${count} Products` : "Custom Made"}
                              </p>
                            </div>
                            <ArrowUpRight
                              size={14}
                              className={`shrink-0 transition-all duration-200 ${
                                isSubHovered
                                  ? "text-[#FCA600] translate-x-0.5 -translate-y-0.5"
                                  : "text-[#78716C] dark:text-gray-400 group-hover:text-[#FCA600] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                              }`}
                            />
                          </MainSiteLink>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-[#C67D00]/30 dark:border-white/15 bg-[#FAF7F2] dark:bg-white/[0.02] p-6 text-center">
                      <p className="font-bold text-lg text-[#18181B] dark:text-white">
                        Custom {activeCategory?.title} Manufacturing
                      </p>
                      <p className="text-xs text-[#494540] dark:text-gray-400 mt-1.5">
                        Engineered with genuine leather, high-density impact padding, and custom
                        private labeling.
                      </p>
                      {activeCategory && (
                        <MainSiteLink
                          href={`/categoryproducts?category=${encodeURIComponent(
                            activeCategory.title
                          )}`}
                          onClick={onClose}
                          className="inline-flex items-center gap-2 mt-4 text-[10px] uppercase tracking-[0.2em] font-bold text-[#C67D00] dark:text-[#FCA600] border-b border-[#FCA600] pb-0.5 hover:opacity-80 transition-opacity"
                        >
                          View Line
                          <ArrowRight size={12} />
                        </MainSiteLink>
                      )}
                    </div>
                  )}
                </div>

                {/* Manufacturing Trust Footer */}
                <div className="pt-4 mt-5 border-t border-[#C67D00]/15 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {["OEM Private Label", "Genuine Leather", "Global Export"].map((tag) => (
                      <span
                        key={tag}
                        className="text-[9px] uppercase tracking-[0.16em] font-bold px-2.5 py-1 rounded-full bg-[#F4EFE6] dark:bg-white/5 border border-[#C67D00]/20 dark:border-white/10 text-[#494540] dark:text-gray-300"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <MainSiteLink
                    href="/contact"
                    onClick={onClose}
                    className="text-[10px] uppercase tracking-[0.18em] font-bold text-[#C67D00] dark:text-[#FCA600] hover:underline"
                  >
                    Request OEM Quote &rarr;
                  </MainSiteLink>
                </div>
              </div>

              {/* COLUMN 3: VISUAL CURATED PREVIEW & SPOTLIGHT PRODUCTS */}
              <div className="col-span-4 p-5 flex flex-col justify-between bg-[#FAF7F2]/60 dark:bg-[#0A0D13]/60">
                <div>
                  <div className="flex items-center justify-between mb-3 px-1">
                    <span className="text-[10px] uppercase tracking-[0.26em] text-[#C67D00] dark:text-[#FCA600] font-bold flex items-center gap-1.5">
                      <Sparkles size={11} />
                      03 / {activeSub ? activeSub.title : "Curated Preview"}
                    </span>
                  </div>

                  {/* Hero Visual Card */}
                  {activeCategory && (
                    <MainSiteLink
                      href={
                        activeSub
                          ? `/categoryproducts?category=${encodeURIComponent(
                              activeCategory.title
                            )}&subcategory=${encodeURIComponent(activeSub.title)}`
                          : `/categoryproducts?category=${encodeURIComponent(activeCategory.title)}`
                      }
                      onClick={onClose}
                      className="group relative block aspect-[16/10] w-full rounded-2xl overflow-hidden border border-[#C67D00]/25 dark:border-white/10 bg-white dark:bg-[#141822] shadow-sm"
                    >
                      <MediaThumb
                        src={heroPreviewImage}
                        alt={activeSub?.title || activeCategory.title}
                        className={`${
                          isSubHeroProductImage ? "object-contain p-2 bg-white" : "object-cover"
                        } transition-transform duration-700 ease-out group-hover:scale-105`}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />

                      <div className="absolute top-3 left-3">
                        <span className="px-2.5 py-1 rounded-full bg-[#FCA600] text-black text-[9px] uppercase tracking-[0.2em] font-bold shadow-sm">
                          Featured Line
                        </span>
                      </div>

                      <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-3">
                        <div>
                          <p className="font-bold text-lg text-white keep-white leading-tight drop-shadow">
                            {activeSub ? activeSub.title : activeCategory.title}
                          </p>
                          <p className="text-[9px] uppercase tracking-[0.18em] text-zinc-200 keep-white mt-0.5">
                            Factory Direct Craftsmanship
                          </p>
                        </div>
                        <span className="w-8 h-8 rounded-full bg-white text-black flex items-center justify-center shrink-0 shadow transition-transform duration-300 group-hover:scale-110 group-hover:bg-[#FCA600]">
                          <ArrowUpRight size={14} />
                        </span>
                      </div>
                    </MainSiteLink>
                  )}
                </div>

                {/* Mini Spotlight Products */}
                {showcaseProducts.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <p className="text-[10px] uppercase tracking-[0.22em] text-[#78716C] dark:text-gray-400 font-bold px-1">
                      Spotlight Pieces
                    </p>
                    <div className="grid grid-cols-1 gap-2">
                      {showcaseProducts.map((prod) => (
                        <MainSiteLink
                          key={prod.id}
                          href={`/products/${prod.slug || prod.id}`}
                          onClick={onClose}
                          className="group flex items-center gap-3 p-2 rounded-xl bg-white dark:bg-[#141822] border border-[#C67D00]/20 dark:border-white/10 hover:border-[#FCA600] transition-all duration-200 shadow-xs"
                        >
                          <div className="relative w-12 h-12 rounded-lg overflow-hidden shrink-0 bg-white border border-black/5 dark:border-white/10 p-1">
                            <MediaThumb
                              src={prod.img_src}
                              alt={prod.name}
                              className="object-contain transition-transform duration-500 group-hover:scale-105"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-xs sm:text-sm text-[#18181B] dark:text-white truncate group-hover:text-[#C67D00] dark:group-hover:text-[#FCA600] transition-colors">
                              {prod.name}
                            </p>
                            <p className="text-[10px] uppercase tracking-[0.14em] text-[#78716C] dark:text-gray-400 truncate mt-0.5">
                              {prod.article_no ? `Art. ${prod.article_no}` : "Custom Spec"}
                              {prod.subcategory ? ` • ${prod.subcategory}` : ""}
                            </p>
                          </div>
                          <ArrowRight
                            size={13}
                            className="shrink-0 mr-1 text-[#78716C] dark:text-gray-400 group-hover:text-[#FCA600] group-hover:translate-x-0.5 transition-all"
                          />
                        </MainSiteLink>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
