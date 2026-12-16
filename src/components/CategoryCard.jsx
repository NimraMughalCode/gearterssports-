"use client";

import Link from "next/link";
import Image from "next/image";

export default function CategoryCard({ category }) {
  const isLocal = category.img_src?.startsWith("/");
  const subCount = Array.isArray(category.subcategories)
    ? category.subcategories.length
    : 0;

  return (
    <Link
      href={`/categoryproducts?category=${encodeURIComponent(category.title)}`}
      className="group block bg-white dark:bg-[#11141C] border border-[#C67D00]/25 dark:border-[#FCA600]/20 p-2.5 sm:p-3 rounded-2xl transition-all duration-300 hover:-translate-y-1.5 hover:border-[#C67D00] dark:hover:border-[#FCA600] shadow-[0_8px_24px_-6px_rgba(198,125,0,0.10)] hover:shadow-[0_18px_38px_-10px_rgba(198,125,0,0.22)] dark:shadow-none dark:hover:shadow-[0_14px_32px_-8px_rgba(252,166,0,0.22)]"
    >
      {/* Framed Editorial Visual Window */}
      <div className="relative overflow-hidden bg-[#F4EFE6] dark:bg-[#181C26] aspect-square rounded-xl border border-[#C67D00]/15 dark:border-white/5">
        {isLocal ? (
          <Image
            src={category.img_src}
            alt={category.title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-105 pointer-events-none"
          />
        ) : (
          <img
            src={category.img_src}
            alt={category.title}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 pointer-events-none"
          />
        )}





        {/* Minimal Brand Watermark */}
        <div className="absolute bottom-2 right-2 w-7 h-7 sm:w-8 sm:h-8 rounded-lg p-1 pointer-events-none bg-black/85 border border-[#FCA600]/30 shadow">
          <Image
            src="/logo-trans.png"
            alt="Gearters Logo"
            width={32}
            height={32}
            className="w-full h-full object-contain pointer-events-none"
          />
        </div>
      </div>

      {/* Luminous Card Metadata Footer */}
      <div className="pt-3 sm:pt-3.5 pb-1 px-1 text-left">
        <h3 className="font-editorial font-bold text-lg sm:text-2xl text-[#18181B] dark:text-white tracking-wide leading-tight group-hover:italic group-hover:text-[#C67D00] dark:group-hover:text-[#FCA600] transition-all duration-300 truncate">
          {category.title}
        </h3>

        <div className="mt-2 pt-2 border-t border-[#C67D00]/15 dark:border-white/10 flex items-center justify-between">
          <p className="text-[#78716C] dark:text-gray-400 text-[9px] sm:text-[10px] uppercase tracking-[0.2em] font-semibold group-hover:text-[#18181B] dark:group-hover:text-white transition-colors duration-300">
            View Products
          </p>
          <span className="text-xs text-[#C67D00] dark:text-[#FCA600] font-bold inline-block transition-transform duration-300 group-hover:translate-x-1">
            &rarr;
          </span>
        </div>
      </div>
    </Link>
  );
}
