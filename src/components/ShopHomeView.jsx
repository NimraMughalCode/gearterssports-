"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import {
  ShoppingBag,
  Sparkles,
  ShieldCheck,
  Truck,
  ArrowRight,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { fetchCategories } from "@/ReduxToolkit/CategoriesSlice";
import { fetchProducts } from "@/ReduxToolkit/ProductsSlice";
import { openCart, selectCartCount } from "@/ReduxToolkit/CartSlice";
import { isProductShopReady } from "@/app/utils/storeConfig";
import { useStoreMode } from "@/context/StoreModeContext";
import ProductCard from "@/components/ProductCard";

export default function ShopHomeView() {
  const dispatch = useDispatch();
  const { showcaseHref } = useStoreMode();

  const { categories = [], fetched: categoriesFetched } = useSelector(
    (state) => state.categories || {}
  );
  const {
    products = [],
    fetchedProducts,
    loading: productsLoading,
  } = useSelector((state) => state.products || {});
  const cartCount = useSelector(selectCartCount);

  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortBy, setSortBy] = useState("featured"); // featured | price_asc | price_desc
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (!categoriesFetched) dispatch(fetchCategories());
    if (!fetchedProducts) dispatch(fetchProducts());
  }, [dispatch, categoriesFetched, fetchedProducts]);

  // Only show products that have a price set in Admin
  const pricedProducts = useMemo(() => {
    return (Array.isArray(products) ? products : []).filter(isProductShopReady);
  }, [products]);

  const categoryTabs = useMemo(() => {
    if (!Array.isArray(categories) || categories.length === 0) return [];
    return categories.filter((cat) => {
      const subs = Array.isArray(cat.subcategories) ? cat.subcategories : [];
      return pricedProducts.some((p) => subs.includes(p.subcategory));
    });
  }, [categories, pricedProducts]);

  const visibleProducts = useMemo(() => {
    let list = [...pricedProducts];

    if (selectedCategory !== "all") {
      const cat = categories.find((c) => c.title === selectedCategory);
      const subs = Array.isArray(cat?.subcategories) ? cat.subcategories : [];
      list = list.filter((p) => subs.includes(p.subcategory));
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.name?.toLowerCase().includes(q) ||
          p.article_no?.toLowerCase().includes(q) ||
          p.subcategory?.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q)
      );
    }

    if (sortBy === "price_asc") {
      list.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortBy === "price_desc") {
      list.sort((a, b) => Number(b.price) - Number(a.price));
    }

    return list;
  }, [pricedProducts, categories, selectedCategory, searchQuery, sortBy]);

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#18181B]">
      {/* Shop Hero Banner */}
      <section className="relative overflow-hidden border-b border-[#E8DEC8] bg-gradient-to-b from-[#FAF7F2] via-[#F7F1E7] to-[#FAF7F2]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 right-0 w-[520px] h-[520px] rounded-full bg-[#FCA600]/15 blur-3xl"
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-20 relative z-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#C67D00]/25 shadow-xs mb-5">
                <Sparkles className="w-3.5 h-3.5 text-[#C67D00]" />
                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C67D00]">
                  Gearters Direct Storefront
                </span>
              </div>

              <h1 className="font-editorial text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.06] text-[#18181B]">
                Championship Gear,{" "}
                <span className="italic font-semibold text-[#C67D00]">
                  Ready to Ship.
                </span>
              </h1>

              <p className="mt-4 text-sm sm:text-base text-[#5E5241] leading-relaxed max-w-xl">
                Shop competition-grade boxing gloves, headgear, and training equipment directly
                from our craftsmen — individually priced and stocked for immediate dispatch.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <a
                  href="#shop-catalog"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#18181B] hover:bg-[#C67D00] text-white keep-white text-xs font-bold uppercase tracking-[0.16em] transition shadow-lg"
                >
                  <ShoppingBag className="w-4 h-4 text-[#FCA600]" />
                  Browse In-Stock Gear
                </a>

                <button
                  type="button"
                  onClick={() => dispatch(openCart())}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white border border-[#D8CBB4] hover:border-[#C67D00] text-[#18181B] text-xs font-bold uppercase tracking-[0.14em] transition cursor-pointer"
                >
                  View Bag ({cartCount})
                </button>

                {showcaseHref.startsWith("/") ? (
                  <Link
                    href={showcaseHref}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B5E4C] hover:text-[#C67D00] transition px-2"
                  >
                    Custom Bulk / OEM Manufacturing
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                ) : (
                  <a
                    href={showcaseHref}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B5E4C] hover:text-[#C67D00] transition px-2"
                  >
                    Custom Bulk / OEM Manufacturing
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>

            {/* Store Trust Pillars */}
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3 lg:w-72 shrink-0">
              {[
                {
                  icon: ShieldCheck,
                  title: "Factory-Direct Pricing",
                  desc: "Zero retail middleman markups",
                },
                {
                  icon: Truck,
                  title: "Express Worldwide Dispatch",
                  desc: "Tracked courier delivery from studio",
                },
                {
                  icon: ShoppingBag,
                  title: `${pricedProducts.length} Ready-to-Buy Styles`,
                  desc: "Curated priced stock only",
                },
              ].map((perk) => (
                <div
                  key={perk.title}
                  className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/85 border border-[#EAE0CE] shadow-xs"
                >
                  <div className="w-9 h-9 rounded-xl bg-[#FCA600]/15 text-[#C67D00] flex items-center justify-center shrink-0">
                    <perk.icon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-heading text-xs font-bold text-[#18181B]">
                      {perk.title}
                    </p>
                    <p className="text-[11px] text-[#6B5E4C] mt-0.5">{perk.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Controls & Grid */}
      <section id="shop-catalog" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Filter Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#E8DEC8]">
          {/* Category Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                selectedCategory === "all"
                  ? "bg-[#18181B] text-white keep-white shadow-sm"
                  : "bg-white border border-[#E2D6C1] text-[#5E5241] hover:border-[#C67D00]"
              }`}
            >
              All Gear ({pricedProducts.length})
            </button>
            {categoryTabs.map((cat) => (
              <button
                key={cat.id || cat.title}
                type="button"
                onClick={() => setSelectedCategory(cat.title)}
                className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                  selectedCategory === cat.title
                    ? "bg-[#18181B] text-white keep-white shadow-sm"
                    : "bg-white border border-[#E2D6C1] text-[#5E5241] hover:border-[#C67D00]"
                }`}
              >
                {cat.title}
              </button>
            ))}
          </div>

          {/* Search & Sort */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-[#8C7F6A] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search priced products..."
                className="w-full h-10 pl-10 pr-4 rounded-full bg-white border border-[#DFD2BC] text-xs font-medium text-[#18181B] placeholder:text-[#8C7F6A] focus:outline-none focus:border-[#C67D00]"
              />
            </div>

            <div className="relative flex items-center">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#C67D00] absolute left-3.5 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="h-10 pl-9 pr-4 rounded-full bg-white border border-[#DFD2BC] text-xs font-semibold text-[#18181B] focus:outline-none focus:border-[#C67D00] cursor-pointer"
                aria-label="Sort products"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Grid Output */}
        {productsLoading && !fetchedProducts ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6 pt-8">
            {[...Array(8)].map((_, i) => (
              <div
                key={i}
                className="h-80 rounded-2xl bg-white border border-[#EAE0CE] animate-pulse"
              />
            ))}
          </div>
        ) : visibleProducts.length === 0 ? (
          <div className="text-center py-20 px-4 rounded-3xl bg-white border border-[#E8DEC8] mt-8">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FAF7F2] border border-[#E6D9C2] flex items-center justify-center text-[#C67D00] mb-4">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <h2 className="font-editorial text-2xl font-bold text-[#18181B]">
              {pricedProducts.length === 0
                ? "Ready-to-Buy Gear Coming Soon"
                : "No matching products found"}
            </h2>
            <p className="text-sm text-[#6B5E4C] max-w-md mx-auto mt-2 leading-relaxed">
              {pricedProducts.length === 0
                ? "Set a USD price on any product in Admin → Manage Products to list it here with instant Add to Bag."
                : "Try clearing your search or selecting All Gear above."}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {pricedProducts.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("all");
                    setSearchQuery("");
                    setSortBy("featured");
                  }}
                  className="px-6 py-2.5 rounded-full bg-[#18181B] text-white keep-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Reset Filters
                </button>
              ) : (
                <Link
                  href="/products"
                  className="px-6 py-2.5 rounded-full bg-[#18181B] text-white keep-white text-xs font-bold uppercase tracking-wider"
                >
                  Browse Full Catalog
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5 md:gap-6 pt-8">
            {visibleProducts.map((product) => (
              <ProductCard key={product.id || product._id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
