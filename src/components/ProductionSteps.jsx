"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@iconify/react";

const GLOVE_PRODUCTION_STEPS = [
  {
    step: "01",
    phase: "Leather & Core Prep",
    title: "Material Selection & Patterning",
    icon: "ri:ruler-2-line",
    tag: "Stage 01 • Foundation",
    summary:
      "Every glove begins with Grade-A cowhide or engineered microfiber inspection, ergonomic pattern grading (8oz–18oz), and multi-layer foam lamination.",
    bullets: [
      {
        label: "Select Cowhide & Liner",
        detail:
          "Inspect full-grain cowhide leather, matte PU, or microfiber skins paired with breathable moisture-wicking satin nylon lining.",
      },
      {
        label: "Calibrate Foam Density",
        detail:
          "Layer high-density EVA, latex, and injected molded foam (IMF) sheets to match exact 8oz competition or 16oz sparring weights.",
      },
      {
        label: "Prepare Custom Branding",
        detail:
          "Finalize screen-print stencils, embossed leather cuff patches, and woven wrist labels for OEM private-label orders.",
      },
    ],
  },
  {
    step: "02",
    phase: "Precision Layout",
    title: "Die-Cutting & Ergonomic Molding",
    icon: "ri:scissors-cut-line",
    tag: "Stage 02 • Cutting",
    summary:
      "Hydraulic clicker presses punch symmetrical glove shells, thumb locks, breathable palm panels, and cuff straps with millimeter accuracy.",
    bullets: [
      {
        label: "Die-Cut Leather Panels",
        detail:
          "Punch the outer striking shell, inner palm, curved thumb stall, and wrist cuff from grain-matched leather hides.",
      },
      {
        label: "Shape Contoured Padding",
        detail:
          "Bevel and pre-curve multi-density knuckle foam inserts so the hand closes naturally without wrist or knuckle strain.",
      },
      {
        label: "Perforate Palm & Emboss",
        detail:
          "Punch airflow ventilation holes across the palm and apply crisp heat-embossed or metallic logos before assembly.",
      },
    ],
  },
  {
    step: "03",
    phase: "Handcrafted Construction",
    title: "Reinforced Stitching & Cuff Assembly",
    icon: "ri:shield-star-line",
    tag: "Stage 03 • Assembly",
    summary:
      "Master artisans unite leather outer shells, nylon welted piping, attached thumb safety locks, and padded wrist cuffs with high-tensile bonded thread.",
    bullets: [
      {
        label: "Lock-Stitch Thumb Bridge",
        detail:
          "Secure the ergonomic attached thumb unit to prevent thumb hyperextension and injuries during heavy sparring.",
      },
      {
        label: "Insert Shock-Shield Core",
        detail:
          "Seat the laminated knuckle foam and padded grip bar seamlessly inside the double-stitched satin inner lining.",
      },
      {
        label: "Weld Welted Piping Seams",
        detail:
          "Double-stitch exterior shell seams with reinforced nylon piping so gloves withstand thousands of heavy-bag rounds.",
      },
      {
        label: "Attach Velcro or Lace Cuff",
        detail:
          "Mount full wrap-around hook-and-loop straps or precision lace channels for rock-solid wrist support and stability.",
      },
    ],
  },
  {
    step: "04",
    phase: "Factory Quality Lab",
    title: "Weight Calibration & Final Inspection",
    icon: "ri:shield-check-line",
    tag: "Stage 04 • QA & Export",
    summary:
      "Digital ounce-weight matching, seam-tension testing, left-right symmetry inspection, and export-ready protective packaging for worldwide dispatch.",
    bullets: [
      {
        label: "Digital Ounce Calibration",
        detail:
          "Weigh every left and right glove pair on calibrated scales to guarantee exact ounce balance and tournament consistency.",
      },
      {
        label: "Symmetry & Export Packing",
        detail:
          "Trim stray threads, test strap grip and seam integrity, and seal pairs inside moisture-protected bags or custom retail boxes.",
      },
    ],
  },
];

export default function ProductionSteps() {
  const sectionRef = useRef(null);
  const cardRefs = useRef([]);
  const activeIndexRef = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    let rafId = null;

    const updateStackProgress = () => {
      rafId = null;
      const sectionEl = sectionRef.current;
      if (sectionEl) {
        const sRect = sectionEl.getBoundingClientRect();
        if (sRect.bottom < -100 || sRect.top > window.innerHeight + 100) {
          return;
        }
      }

      let currentActive = 0;

      cardRefs.current.forEach((el, idx) => {
        if (!el) return;

        const stickyTop = 104 + idx * 18;
        const rect = el.getBoundingClientRect();

        if (rect.top <= stickyTop + 40) {
          currentActive = idx;
        }

        const nextEl = cardRefs.current[idx + 1];
        if (nextEl) {
          const nextRect = nextEl.getBoundingClientRect();
          const overlapDistance = Math.max(0, 440 - nextRect.top);
          const progress = Math.min(1, overlapDistance / 280);
          el.style.transform = `scale(${1 - progress * 0.05})`;
          el.style.opacity = `${1 - progress * 0.16}`;
        } else {
          el.style.transform = "scale(1)";
          el.style.opacity = "1";
        }
      });

      if (activeIndexRef.current !== currentActive) {
        activeIndexRef.current = currentActive;
        setActiveIndex(currentActive);
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(updateStackProgress);
      }
    };

    updateStackProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="glove-crafting"
      className="py-16 md:py-24 bg-[#F4EFE6] dark:bg-[#090B10] border-t border-[#C67D00]/20 dark:border-white/10 transition-colors duration-500 font-sans"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Editorial Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 pb-6 border-b border-[#C67D00]/20 dark:border-white/10 gap-4">
          <div>
            <span className="text-[10px] uppercase tracking-[0.32em] text-[#C67D00] dark:text-[#FCA600] font-bold block mb-2">
              02 / Glove Engineering Process
            </span>
            <h2 className="font-editorial font-bold text-3xl sm:text-4xl md:text-5xl text-[#18181B] dark:text-white tracking-tight leading-none">
              How We Craft{" "}
              <span className="italic font-semibold text-[#C67D00] dark:text-[#FCA600]">
                Every Glove
              </span>
            </h2>
          </div>

          {/* Live Step Progress Indicator */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              {GLOVE_PRODUCTION_STEPS.map((s, i) => (
                <span
                  key={s.step}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    activeIndex === i
                      ? "w-8 bg-[#C67D00] dark:bg-[#FCA600]"
                      : "w-2 bg-[#C67D00]/25 dark:bg-white/15"
                  }`}
                />
              ))}
            </div>
            <span className="text-[11px] uppercase tracking-[0.22em] text-[#18181B] dark:text-white font-bold">
              Step {GLOVE_PRODUCTION_STEPS[activeIndex]?.step} / 04
            </span>
          </div>
        </div>

        {/* Sticky Overlapping Card Stack */}
        <div className="relative flex flex-col gap-10 pb-8">
          {GLOVE_PRODUCTION_STEPS.map((item, index) => {
            const topOffset = 104 + index * 18;

            return (
              <div
                key={item.step}
                ref={(el) => {
                  cardRefs.current[index] = el;
                }}
                style={{
                  top: `${topOffset}px`,
                  zIndex: index + 1,
                  willChange: "transform, opacity",
                }}
                className="sticky origin-top"
              >
                <div className="relative overflow-hidden bg-white dark:bg-[#11141C] border border-[#C67D00]/25 dark:border-[#FCA600]/25 rounded-3xl p-6 sm:p-10 md:p-12 shadow-[0_20px_50px_-14px_rgba(198,125,0,0.14)] dark:shadow-[0_20px_50px_-14px_rgba(0,0,0,0.75)]">
                  {/* Subtle Architectural Grid Accent */}
                  <div className="absolute inset-0 bg-grid-storefront opacity-65 pointer-events-none" />

                  {/* Oversized Watermark Step Index */}
                  <span
                    aria-hidden="true"
                    className="hidden sm:block absolute -top-4 right-8 font-editorial italic font-bold text-[7.5rem] leading-none text-[#C67D00] dark:text-[#FCA600] opacity-[0.07] dark:opacity-[0.08] select-none pointer-events-none"
                  >
                    {item.step}
                  </span>

                  <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Left: Step Badge, Icon & Title */}
                    <div className="lg:col-span-5 flex flex-col justify-between space-y-5">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-2xl bg-[#18181B] dark:bg-[#FCA600] text-white dark:text-black keep-white flex items-center justify-center shadow-sm shrink-0">
                          <Icon icon={item.icon} width="20" />
                        </div>
                        <div>
                          <span className="text-[10px] uppercase tracking-[0.24em] text-[#78716C] dark:text-gray-400 font-bold block">
                            {item.phase}
                          </span>
                          <span className="text-[11px] uppercase tracking-[0.2em] text-[#C67D00] dark:text-[#FCA600] font-bold">
                            {item.tag}
                          </span>
                        </div>
                      </div>

                      <div>
                        <h3 className="font-editorial font-bold text-3xl sm:text-4xl text-[#18181B] dark:text-white tracking-tight leading-tight">
                          {index + 1}. {item.title}
                        </h3>
                        <p className="text-sm text-[#494540] dark:text-gray-300 font-normal leading-relaxed mt-3 max-w-md">
                          {item.summary}
                        </p>
                      </div>

                      <div className="hidden lg:flex items-center gap-2 pt-2">
                        <span className="px-3.5 py-1 rounded-full border border-[#C67D00]/25 dark:border-[#FCA600]/25 bg-[#FAF7F2] dark:bg-[#161B26] text-[10px] font-bold uppercase tracking-[0.18em] text-[#18181B] dark:text-white">
                          {item.bullets.length} Precision Checkpoints
                        </span>
                      </div>
                    </div>

                    {/* Right: Step-by-Step Craft Breakdown */}
                    <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {item.bullets.map((bullet, bIdx) => (
                        <div
                          key={bIdx}
                          className="bg-[#FAF7F2] dark:bg-[#161B26] border border-[#C67D00]/20 dark:border-white/10 rounded-2xl p-5 hover:border-[#C67D00] dark:hover:border-[#FCA600] transition-colors duration-200"
                        >
                          <div className="flex items-center gap-2.5 mb-2">
                            <span className="w-6 h-6 rounded-full bg-[#18181B] dark:bg-[#FCA600] text-white dark:text-black keep-white text-[10px] font-bold flex items-center justify-center shrink-0">
                              {bIdx + 1}
                            </span>
                            <h4 className="font-sans font-bold text-xs uppercase tracking-[0.12em] text-[#18181B] dark:text-white">
                              {bullet.label}
                            </h4>
                          </div>
                          <p className="text-xs sm:text-[13px] text-[#494540] dark:text-gray-300 font-normal leading-relaxed">
                            {bullet.detail}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
