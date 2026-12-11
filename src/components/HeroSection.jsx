"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "@iconify/react";
import Hero3DScene from "./Hero3DScene";

const GLOVE_COLORWAYS = [
  { id: "obsidian", label: "Obsidian & Gold", dotColor: "#C67D00" },
  { id: "crimson", label: "Championship Red", dotColor: "#A61C17" },
  { id: "champagne", label: "Champagne Ivory", dotColor: "#D8CCB8" },
];

export default function HeroSection() {
  const [viewPreset, setViewPreset] = useState("front");
  const [colorwayIndex, setColorwayIndex] = useState(0);
  const [hasInteracted, setHasInteracted] = useState(false);

  const toggleViewPreset = () => {
    setViewPreset((prev) => (prev === "front" ? "back" : "front"));
  };

  const cycleColorway = () => {
    setColorwayIndex((prev) => (prev + 1) % GLOVE_COLORWAYS.length);
  };

  const activeColorway = GLOVE_COLORWAYS[colorwayIndex];

  return (
    <section className="relative min-h-[calc(100vh-90px)] flex items-center justify-center overflow-hidden bg-[#FAF7F2] dark:bg-[#080A0F] text-[#18181B] dark:text-white py-10 sm:py-14 lg:py-16 border-b border-[#C67D00]/20 dark:border-[#FCA600]/20 transition-colors duration-500 select-none">
      {/* 1. Architectural Grid Backdrop */}
      <div className="absolute inset-0 bg-grid-storefront opacity-100 pointer-events-none" />

      {/* 2. Soft Warm Champagne / Gold Studio Ambient Glow */}
      <div
        className="absolute -top-28 right-[8%] w-[540px] h-[540px] rounded-full pointer-events-none"
        style={{
          background:
            "radial-gradient(circle, rgba(252, 166, 0, 0.16) 0%, rgba(198, 125, 0, 0.05) 45%, transparent 70%)",
        }}
      />

      {/* 3. Full-Stage Interactive 360° 3D Boxing Gloves & Orbital Sculpture */}
      <Hero3DScene
        viewPreset={viewPreset}
        colorway={activeColorway.id}
        onInteract={() => setHasInteracted(true)}
      />

      {/* 4. Hero Content Overlay */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center pointer-events-none">
        {/* Left Column: Editorial Typography & Actions */}
        <div className="lg:col-span-6 flex flex-col text-left space-y-6 sm:space-y-7 min-w-0 animate-fade-in-slide-up">
          <div className="inline-flex items-center gap-2 sm:gap-2.5 bg-white/95 dark:bg-[#121620]/95 border border-[#C67D00]/30 dark:border-[#FCA600]/30 px-3.5 sm:px-4 py-1.5 rounded-full w-fit max-w-full shadow-sm pointer-events-auto">
            <span className="flex h-2 w-2 relative shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#C67D00] dark:bg-[#FCA600] opacity-70" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#C67D00] dark:bg-[#FCA600]" />
            </span>
            <span className="text-[#18181B] dark:text-white text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.14em] sm:tracking-[0.22em] leading-snug">
              Direct Boxing Gear Factory &bull; Custom OEM &amp; Export
            </span>
          </div>

          <h1 className="font-editorial font-bold text-[2.55rem] sm:text-6xl lg:text-[4.5rem] xl:text-[4.85rem] leading-[0.96] text-[#18181B] dark:text-white tracking-[-0.02em]">
            <span className="block">Custom Boxing Gloves &amp;</span>
            <span className="block italic font-semibold text-[#C67D00] dark:text-[#FCA600] mt-1">
              Combat Gear Manufacturer
            </span>
          </h1>

          <p className="text-[#494540] dark:text-gray-300 text-sm md:text-base max-w-lg font-normal leading-relaxed tracking-wide">
            Gearters Sports crafts world-class boxing gloves, MMA equipment, and custom
            protective gear with genuine cowhide leather, engineered impact foam, and your
            private label — trusted by fighters, gyms, and distributors worldwide.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 pt-1 pointer-events-auto">
            <Link
              href="/products"
              className="px-9 py-4 bg-[#18181B] dark:bg-[#FCA600] text-white dark:text-black font-bold tracking-[0.22em] uppercase text-[11px] text-center rounded-full shadow-[0_14px_35px_-10px_rgba(24,24,27,0.35)] hover:bg-[#C67D00] dark:hover:bg-[#E59500] hover:scale-[1.02] transition-all duration-300 flex items-center justify-center gap-2.5 keep-white"
            >
              Browse Products
              <Icon icon="ri:arrow-right-line" width="15" />
            </Link>

            <a
              href="https://wa.me/923279988069"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat on WhatsApp"
              className="px-9 py-4 border-2 border-[#18181B] dark:border-[#FCA600] text-[#18181B] dark:text-white font-bold tracking-[0.22em] uppercase text-[11px] text-center rounded-full bg-white/95 dark:bg-transparent hover:bg-[#18181B] hover:text-white dark:hover:bg-[#FCA600] dark:hover:text-black transition-all duration-300 flex items-center justify-center gap-2.5 shadow-sm"
            >
              <Icon icon="ri:whatsapp-line" width="16" />
              Chat on WhatsApp
            </a>
          </div>

          <div className="pt-6 border-t border-[#C67D00]/20 dark:border-white/10 grid grid-cols-3 gap-4 max-w-md">
            <div>
              <p className="font-editorial italic font-bold text-2xl sm:text-3xl text-[#18181B] dark:text-white">
                8+ <span className="text-[#C67D00] dark:text-[#FCA600]">Yrs</span>
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#78716C] dark:text-gray-400 mt-0.5">
                Factory Experience
              </p>
            </div>
            <div>
              <p className="font-editorial italic font-bold text-2xl sm:text-3xl text-[#18181B] dark:text-white">
                100+
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#78716C] dark:text-gray-400 mt-0.5">
                Gyms &amp; Partners
              </p>
            </div>
            <div>
              <p className="font-editorial italic font-bold text-2xl sm:text-3xl text-[#18181B] dark:text-white">
                OEM/ODM
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#78716C] dark:text-gray-400 mt-0.5">
                Private Labeling
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Floating Glass HUD Pills Framing the Live 3D Boxing Gloves */}
        <div className="lg:col-span-6 relative min-h-[360px] sm:min-h-[430px] lg:min-h-[500px]">
          {/* Top-Left HUD Pill: Toggle 3D Backside / Front Studio View */}
          <button
            type="button"
            onClick={toggleViewPreset}
            className="pointer-events-auto absolute top-6 left-2 sm:left-6 bg-white/95 dark:bg-[#121620]/95 border border-[#C67D00]/30 hover:border-[#C67D00] px-4 py-2 rounded-full shadow-md flex items-center gap-2 transition-all duration-300 cursor-pointer hover:scale-[1.03]"
            title="Click to flip between Front and Backside 3D boxing glove views"
          >
            <Icon icon="ri:refresh-line" className="text-xs text-[#C67D00] dark:text-[#FCA600]" />
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#18181B] dark:text-white">
              {viewPreset === "front" ? "3D Front View" : "3D Backside View"}
            </span>
          </button>

          {/* Top-Right HUD Pill: Interactive Leather Finish / Colorway Switcher */}
          <button
            type="button"
            onClick={cycleColorway}
            className="pointer-events-auto absolute top-16 right-0 sm:right-2 bg-white/95 dark:bg-[#121620]/95 border border-[#C67D00]/30 hover:border-[#C67D00] px-4 py-2 rounded-full shadow-md flex items-center gap-2 transition-all duration-300 cursor-pointer hover:scale-[1.03]"
            title="Click to cycle 3D leather glove finish"
          >
            <span
              className="w-2.5 h-2.5 rounded-full border border-black/15"
              style={{ backgroundColor: activeColorway.dotColor }}
            />
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#18181B] dark:text-white">
              {activeColorway.label}
            </span>
          </button>

          {/* Bottom-Left 360° Drag Indicator */}
          <div
            className={`absolute bottom-10 left-2 sm:left-6 flex flex-col items-center gap-2 transition-opacity duration-500 ${
              hasInteracted ? "opacity-75" : "opacity-100"
            }`}
          >
            <div className="w-12 h-12 rounded-full bg-[#18181B] dark:bg-[#FCA600] text-white dark:text-black flex items-center justify-center shadow-lg border border-[#C67D00]/40 keep-white">
              <div className="flex flex-col items-center leading-none">
                <span className="text-[11px] font-bold tracking-tight">360°</span>
                <Icon icon="ri:drag-move-2-line" className="text-xs mt-0.5 opacity-85" />
              </div>
            </div>
            <span className="text-[9px] font-bold uppercase tracking-[0.24em] text-[#18181B] dark:text-white bg-white/95 dark:bg-[#121620]/95 px-2.5 py-0.5 rounded-full border border-[#C67D00]/25">
              Drag To Rotate
            </span>
          </div>

          {/* Bottom-Right Spec Badge */}
          <div className="hidden sm:flex pointer-events-auto absolute bottom-12 right-2 bg-white/95 dark:bg-[#121620]/95 border border-[#C67D00]/30 px-4 py-2 rounded-full shadow-md items-center gap-2">
            <Icon
              icon="ri:shield-star-line"
              className="text-sm text-[#C67D00] dark:text-[#FCA600]"
            />
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#18181B] dark:text-white">
              100% Full-Grain Cowhide
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
