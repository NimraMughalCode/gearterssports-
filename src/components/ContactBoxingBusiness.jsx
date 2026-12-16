"use client";

import React, { useState, useRef, useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast, Toaster } from "react-hot-toast";
import { Icon } from "@iconify/react";
import {
  User,
  Phone,
  Mail,
  MessageSquare,
  ArrowRight,
  MapPin,
  Globe,
  ShieldCheck,
} from "lucide-react";
import ReCAPTCHA from "react-google-recaptcha";
import { useTheme } from "@/context/ThemeContext";
import Contact3DScene from "./Contact3DScene";

const CONTACTBUSINESS_VIEWED_KEY = "contactbusiness-section-viewed";

export default function ContactBoxingBusiness() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  const { isDark } = useTheme();
  const [loading, setLoading] = useState(false);
  const recaptchaRef = useRef(null);
  const [visible, setVisible] = useState(false);
  const sectionRef = useRef(null);

  useEffect(() => {
    if (localStorage.getItem(CONTACTBUSINESS_VIEWED_KEY) === "true") {
      setVisible(true);
      return;
    }
    const observer = new window.IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          localStorage.setItem(CONTACTBUSINESS_VIEWED_KEY, "true");
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  const onSubmit = async (data) => {
    const token = recaptchaRef.current?.getValue();

    if (!token) {
      toast.error("Please complete the reCAPTCHA verification!");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/sendEmail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, gRecaptchaToken: token }),
      });

      const result = await response.json();

      if (response.ok) {
        toast.success("Inquiry sent successfully! Our team will respond within 24 hours.");
        reset();
        recaptchaRef.current?.reset();
      } else {
        toast.error(result.error || "Something went wrong!");
        recaptchaRef.current?.reset();
      }
    } catch (error) {
      toast.error("Something went wrong!");
      recaptchaRef.current?.reset();
    }
    setLoading(false);
  };

  return (
    <section
      id="contact"
      ref={sectionRef}
      className={`w-full transition-all duration-700 ease-out ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
      }`}
    >
      <Toaster position="top-right" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Unified Elevated Split Card */}
        <div className="flex flex-col lg:flex-row rounded-3xl overflow-hidden border border-[#C67D00]/25 dark:border-[#FCA600]/25 shadow-[0_24px_60px_-12px_rgba(198,125,0,0.16)] dark:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8)] bg-white dark:bg-[#0D1017]">
          {/* --- LEFT PANEL: INTERACTIVE 3D GLOBAL EXPORT STAGE --- */}
          <div className="w-full lg:w-5/12 p-3 sm:p-4 bg-white dark:bg-[#0D1017]">
            <div className="relative h-full min-h-[380px] sm:min-h-[440px] lg:min-h-[640px] rounded-2xl overflow-hidden flex flex-col justify-between p-6 sm:p-8 bg-[#090B10] border border-[#FCA600]/25 select-none">
              {/* Architectural Gold Grid */}
              <div
                aria-hidden="true"
                className="absolute inset-0 opacity-65 pointer-events-none"
                style={{
                  backgroundSize: "40px 40px",
                  backgroundImage:
                    "linear-gradient(to right, rgba(252,166,0,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(252,166,0,0.06) 1px, transparent 1px)",
                }}
              />

              {/* Radial Golden Glow */}
              <div
                aria-hidden="true"
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] bg-[#FCA600]/15 blur-[95px] rounded-full pointer-events-none"
              />

              {/* Live 3D Global Export Sculpture */}
              <Contact3DScene />

              {/* Top Overlay Badges */}
              <div className="relative z-10 flex items-center justify-between gap-2 pointer-events-none">
                <span className="inline-flex items-center gap-1.5 text-[10px] bg-[#FCA600] text-black font-bold tracking-[0.2em] uppercase px-3.5 py-1.5 rounded-full shadow-sm">
                  <Globe className="w-3 h-3" />
                  Worldwide Export
                </span>

                <span className="text-[9px] bg-white/10 backdrop-blur-md text-zinc-200 keep-white font-semibold tracking-[0.2em] uppercase px-3 py-1.5 rounded-full border border-white/15 flex items-center gap-1.5">
                  <Icon icon="ri:drag-move-2-line" className="text-xs text-[#FCA600]" />
                  360° Spin
                </span>
              </div>

              {/* Bottom Brand & Hub Lockup */}
              <div className="relative z-10 mt-auto pointer-events-none">
                <h3 className="font-editorial font-bold tracking-tight text-3xl sm:text-4xl lg:text-5xl text-white keep-white leading-none">
                  Gearters{" "}
                  <span className="italic font-normal text-[#FCA600]">Sports</span>
                </h3>
                <p className="text-[10px] font-sans font-semibold tracking-[0.22em] text-zinc-300 keep-white uppercase mt-3 border-t border-white/15 pt-3">
                  Sialkot Factory HQ &bull; Abu Dhabi Regional Hub
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  {["Custom OEM", "Full-Grain Leather", "Express Shipping"].map((pill) => (
                    <span
                      key={pill}
                      className="text-[9px] uppercase tracking-[0.14em] font-semibold px-2.5 py-1 rounded-full bg-white/10 text-zinc-200 keep-white border border-white/10"
                    >
                      {pill}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* --- RIGHT PANEL: LUMINOUS INQUIRY FORM & DIRECTORY --- */}
          <div className="w-full lg:w-7/12 p-6 sm:p-10 lg:p-12 flex flex-col justify-center bg-white dark:bg-[#0D1017]">
            {/* Editorial Eyebrow & Title */}
            <div className="mb-3 flex items-center gap-3">
              <span className="w-7 h-[2px] bg-[#C67D00] dark:bg-[#FCA600]" />
              <span className="text-[#C67D00] dark:text-[#FCA600] text-[10px] uppercase tracking-[0.3em] font-bold">
                Direct Factory Inquiry
              </span>
            </div>

            <h1 className="font-editorial font-bold text-3xl sm:text-4xl lg:text-5xl tracking-tight text-[#18181B] dark:text-white leading-none">
              Let’s Talk{" "}
              <span className="italic font-semibold text-[#C67D00] dark:text-[#FCA600]">
                Boxing Business
              </span>
            </h1>

            <p className="text-[#494540] dark:text-gray-300 mt-3 mb-7 text-xs sm:text-sm tracking-wide font-medium flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#C67D00] dark:text-[#FCA600] shrink-0" />
              Export Worldwide &bull; Premium Leather Quality &bull; Custom Private Labeling
            </p>

            {/* Inquiry Form */}
            <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Name */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#78716C] dark:text-gray-400 flex items-center gap-1.5">
                  <User className="w-3 h-3 text-[#C67D00] dark:text-[#FCA600]" />
                  Your Name *
                </label>
                <input
                  {...register("name", { required: "Name is required" })}
                  type="text"
                  placeholder="John / Gym Brand"
                  className="w-full rounded-xl bg-[#FAF7F2] dark:bg-[#141822] border border-[#C67D00]/25 dark:border-white/10 text-[#18181B] dark:text-white px-4 py-3 text-sm placeholder:text-[#78716C]/70 outline-none transition-all focus:border-[#C67D00] dark:focus:border-[#FCA600] focus:ring-2 focus:ring-[#FCA600]/15"
                />
                {errors.name && (
                  <p className="text-red-500 text-xs mt-0.5">{errors.name.message}</p>
                )}
              </div>

              {/* Phone */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#78716C] dark:text-gray-400 flex items-center gap-1.5">
                  <Phone className="w-3 h-3 text-[#C67D00] dark:text-[#FCA600]" />
                  WhatsApp / Phone *
                </label>
                <input
                  {...register("phone", { required: "Phone number is required" })}
                  type="text"
                  placeholder="+1 / +44 / +92 ..."
                  className="w-full rounded-xl bg-[#FAF7F2] dark:bg-[#141822] border border-[#C67D00]/25 dark:border-white/10 text-[#18181B] dark:text-white px-4 py-3 text-sm placeholder:text-[#78716C]/70 outline-none transition-all focus:border-[#C67D00] dark:focus:border-[#FCA600] focus:ring-2 focus:ring-[#FCA600]/15"
                />
                {errors.phone && (
                  <p className="text-red-500 text-xs mt-0.5">{errors.phone.message}</p>
                )}
              </div>

              {/* Email */}
              <div className="sm:col-span-2 flex flex-col gap-1.5">
                <label className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#78716C] dark:text-gray-400 flex items-center gap-1.5">
                  <Mail className="w-3 h-3 text-[#C67D00] dark:text-[#FCA600]" />
                  Email Address *
                </label>
                <input
                  {...register("email", {
                    required: "Email is required",
                    pattern: {
                      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                      message: "Invalid email address",
                    },
                  })}
                  type="email"
                  placeholder="you@yourcompany.com"
                  className="w-full rounded-xl bg-[#FAF7F2] dark:bg-[#141822] border border-[#C67D00]/25 dark:border-white/10 text-[#18181B] dark:text-white px-4 py-3 text-sm placeholder:text-[#78716C]/70 outline-none transition-all focus:border-[#C67D00] dark:focus:border-[#FCA600] focus:ring-2 focus:ring-[#FCA600]/15"
                />
                {errors.email && (
                  <p className="text-red-500 text-xs mt-0.5">{errors.email.message}</p>
                )}
              </div>

              {/* Message */}
              <div className="sm:col-span-2 flex flex-col gap-1.5">
                <label className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#78716C] dark:text-gray-400 flex items-center gap-1.5">
                  <MessageSquare className="w-3 h-3 text-[#C67D00] dark:text-[#FCA600]" />
                  Order Requirements / Message *
                </label>
                <textarea
                  {...register("message", { required: "Message is required" })}
                  placeholder="Tell us about your desired boxing gloves, MMA gear, quantities, or custom logo branding..."
                  rows={4}
                  className="w-full rounded-xl bg-[#FAF7F2] dark:bg-[#141822] border border-[#C67D00]/25 dark:border-white/10 text-[#18181B] dark:text-white px-4 py-3 text-sm placeholder:text-[#78716C]/70 outline-none resize-none transition-all focus:border-[#C67D00] dark:focus:border-[#FCA600] focus:ring-2 focus:ring-[#FCA600]/15"
                />
                {errors.message && (
                  <p className="text-red-500 text-xs mt-0.5">{errors.message.message}</p>
                )}
              </div>

              {/* reCAPTCHA + Submit Action */}
              <div className="sm:col-span-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
                <div className="overflow-hidden rounded-xl w-fit">
                  <ReCAPTCHA
                    ref={recaptchaRef}
                    theme={isDark ? "dark" : "light"}
                    sitekey={process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY}
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-2.5 px-8 py-4 bg-[#18181B] dark:bg-[#FCA600] hover:bg-[#C67D00] dark:hover:bg-[#E59500] disabled:opacity-50 text-white dark:text-black keep-white text-[11px] uppercase tracking-[0.22em] font-bold rounded-full shadow-md hover:shadow-lg hover:scale-[1.01] transition-all duration-300 cursor-pointer shrink-0"
                >
                  <span>{loading ? "Sending..." : "Send Inquiry"}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>

            {/* --- STRUCTURED CONTACT DIRECTORY --- */}
            <div className="mt-8 pt-6 border-t border-[#C67D00]/20 dark:border-white/10 space-y-5">
              {/* Row 1: Direct Lines, Corporate Emails, Social Channels */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                {/* WhatsApp & Phone */}
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#C67D00] dark:text-[#FCA600]">
                    Direct Lines
                  </p>
                  <div className="flex flex-col gap-2 text-xs font-medium text-[#18181B] dark:text-gray-200">
                    <a
                      href="https://wa.me/923279988069"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 hover:text-[#C67D00] dark:hover:text-[#FCA600] transition"
                    >
                      <Icon icon="logos:whatsapp-icon" width="18" className="shrink-0" />
                      <span>+92 327 9988069</span>
                    </a>
                    <a
                      href="tel:+923279988069"
                      className="inline-flex items-center gap-2 hover:text-[#C67D00] dark:hover:text-[#FCA600] transition"
                    >
                      <Icon
                        icon="mdi:phone"
                        width="18"
                        className="text-[#C67D00] dark:text-[#FCA600] shrink-0"
                      />
                      <span>+92 327 9988069</span>
                    </a>
                  </div>
                </div>

                {/* Corporate Email */}
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#C67D00] dark:text-[#FCA600]">
                    Corporate Email
                  </p>
                  <div className="flex flex-col gap-2 text-xs font-medium text-[#18181B] dark:text-gray-200">
                    <a
                      href="mailto:Info@gearterssports.com"
                      className="inline-flex items-center gap-2 hover:text-[#C67D00] dark:hover:text-[#FCA600] transition break-all"
                    >
                      <Icon
                        icon="mdi:email-outline"
                        width="18"
                        className="text-[#C67D00] dark:text-[#FCA600] shrink-0"
                      />
                      <span>Info@gearterssports.com</span>
                    </a>
                    <a
                      href="mailto:Sportsgearters@gmail.com"
                      className="inline-flex items-center gap-2 hover:text-[#C67D00] dark:hover:text-[#FCA600] transition break-all"
                    >
                      <Icon
                        icon="mdi:email-outline"
                        width="18"
                        className="text-[#C67D00] dark:text-[#FCA600] shrink-0"
                      />
                      <span>Sportsgearters@gmail.com</span>
                    </a>
                  </div>
                </div>

                {/* Social Channels */}
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#C67D00] dark:text-[#FCA600]">
                    Social Channels
                  </p>
                  <div className="flex flex-col gap-2 text-xs font-medium text-[#18181B] dark:text-gray-200">
                    <a
                      href="https://www.instagram.com/gearterssports4"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 hover:text-[#C67D00] dark:hover:text-[#FCA600] transition"
                    >
                      <Icon icon="skill-icons:instagram" width="18" className="shrink-0" />
                      <span>@gearterssports4</span>
                    </a>
                    <a
                      href="https://www.facebook.com/share/16oHMtQQQS/?mibextid=wwXIfr"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 hover:text-[#C67D00] dark:hover:text-[#FCA600] transition"
                    >
                      <Icon icon="logos:facebook" width="18" className="shrink-0" />
                      <span>Gearters Sports</span>
                    </a>
                  </div>
                </div>
              </div>

              {/* Row 2: Global Office Locations */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FAF7F2] dark:bg-[#141822] border border-[#C67D00]/15 dark:border-white/5">
                  <MapPin className="w-4 h-4 text-[#C67D00] dark:text-[#FCA600] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#18181B] dark:text-white">
                      Pakistan Factory HQ
                    </p>
                    <p className="text-xs text-[#494540] dark:text-gray-400 leading-relaxed mt-0.5">
                      Chenab Rangers, Alrehman Road, Mirza Street, Sialkot, Pakistan
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FAF7F2] dark:bg-[#141822] border border-[#C67D00]/15 dark:border-white/5">
                  <MapPin className="w-4 h-4 text-[#C67D00] dark:text-[#FCA600] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#18181B] dark:text-white">
                      UAE Regional Hub
                    </p>
                    <p className="text-xs text-[#494540] dark:text-gray-400 leading-relaxed mt-0.5">
                      Opposite Khalifa University, Muroor Road, Signal 21 Area, Abu Dhabi, UAE
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
