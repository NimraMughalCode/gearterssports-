"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { fetchCategories } from "@/ReduxToolkit/CategoriesSlice";
import CategoryCard from "@/components/CategoryCard";

const CATEGORIES_VIEWED_KEY = "categories-grid-viewed";

export default function CategoriesGrid() {
  const dispatch = useDispatch();
  const [visible, setVisible] = useState(false);
  const sectionRef = useRef(null);

  const { categories = [], loading, fetched } = useSelector(
    (state) => state.categories || {}
  );

  useEffect(() => {
    if (!fetched) {
      dispatch(fetchCategories());
    }
  }, [dispatch, fetched]);

  useEffect(() => {
    if (localStorage.getItem(CATEGORIES_VIEWED_KEY) === "true") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          localStorage.setItem(CATEGORIES_VIEWED_KEY, "true");
          observer.disconnect();
        }
      },
      { threshold: 0.05 }
    );

    if (sectionRef.current) observer.observe(sectionRef.current);

    return () => observer.disconnect();
  }, []);

  if (loading && categories.length === 0) {
    return (
      <section className="py-20 bg-[#FAF7F2] dark:bg-black transition-colors duration-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col items-center">
          <div className="animate-spin rounded-full h-9 w-9 border-2 border-[#C67D00] dark:border-[#FCA600] border-t-transparent" />
          <p className="mt-4 text-[#78716C] dark:text-gray-400 font-sans uppercase text-[10px] tracking-[0.28em] font-semibold">
            Loading Collections...
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      className={`py-16 md:py-20 bg-[#FAF7F2] dark:bg-black text-current transition-all duration-1000 ease-out ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Editorial Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 pb-5 border-b border-[#C67D00]/20 dark:border-white/10 gap-4">
          <div>
            <span className="text-[10px] uppercase tracking-[0.32em] text-[#C67D00] dark:text-[#FCA600] font-bold block mb-2">
              01 / Product Lines
            </span>
            <h2 className="font-editorial font-bold text-3xl sm:text-4xl md:text-5xl text-[#18181B] dark:text-white tracking-tight leading-none">
              Our{" "}
              <span className="italic font-semibold text-[#C67D00] dark:text-[#FCA600]">
                Categories
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center justify-between md:justify-end gap-4">
            <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#494540] dark:text-gray-300 font-semibold">
              Custom Boxing, MMA &amp; Combat Equipment
            </p>
            <Link
              href="/products"
              className="text-[10px] uppercase tracking-[0.2em] font-bold text-[#C67D00] dark:text-[#FCA600] hover:underline flex items-center gap-1"
            >
              Browse All &rarr;
            </Link>
          </div>
        </div>

        {/* Categories Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {categories.map((cat) => (
            <CategoryCard key={cat.id} category={cat} />
          ))}
        </div>
      </div>
    </section>
  );
}
