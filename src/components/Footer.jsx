"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSelector } from "react-redux";
import { useStoreMode } from "@/context/StoreModeContext";
import {
  FaPhone,
  FaEnvelope,
  FaFacebookF,
  FaInstagram,
  FaWhatsapp,
  FaMapMarkerAlt,
} from "react-icons/fa";

export default function Footer() {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");
  const { categories = [] } = useSelector((state) => state.categories || {});
  const { isShopMode, shopHomePath } = useStoreMode();

  if (isAdmin) return null;

  // Minimalist standalone footer for /shop & shop subdomains (no links back to main website)
  if (isShopMode) {
    return (
      <footer className="bg-[#F3ECE1] text-[#494540] px-4 sm:px-6 py-12 border-t border-[#C67D00]/25 font-sans">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <Link href={shopHomePath} className="group flex items-center gap-3 w-max">
            <div className="relative w-11 h-11 rounded-xl bg-white border border-[#C67D00]/30 p-1.5 shadow-xs">
              <Image
                src="/newlogo.png"
                alt="Gearters Sports Store"
                fill
                sizes="44px"
                className="object-contain p-0.5"
              />
            </div>
            <div>
              <h2 className="font-editorial font-bold text-xl tracking-[0.08em] text-[#18181B] uppercase leading-none">
                Gearters{" "}
                <span className="italic font-semibold text-[#C67D00]">
                  Store
                </span>
              </h2>
              <span className="text-[9px] uppercase tracking-[0.22em] text-[#78716C] font-semibold mt-1 block">
                Ready-to-Ship Combat Gear
              </span>
            </div>
          </Link>

          <nav className="flex flex-wrap items-center gap-6 text-xs font-bold uppercase tracking-[0.14em] text-[#494540]">
            <Link href={shopHomePath} className="hover:text-[#C67D00] transition-colors">
              Shop Gear
            </Link>
            <Link href="/account" className="hover:text-[#C67D00] transition-colors">
              My Orders
            </Link>
            <Link href="/checkout" className="hover:text-[#C67D00] transition-colors">
              Checkout
            </Link>
            <a
              href="https://wa.me/923279988069"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#C67D00] transition-colors"
            >
              WhatsApp Support
            </a>
            <a
              href="mailto:Info@gearterssports.com"
              className="hover:text-[#C67D00] transition-colors"
            >
              Info@gearterssports.com
            </a>
          </nav>
        </div>

        <div className="max-w-7xl mx-auto mt-8 pt-6 border-t border-[#C67D00]/20 flex flex-col sm:flex-row justify-between items-center gap-3 text-[10px] font-medium uppercase tracking-[0.18em] text-[#78716C]">
          <p>
            &copy; {new Date().getFullYear()} GEARTERS SPORTS STORE. All Rights Reserved.
          </p>
          <p>Encrypted Stripe Checkout &bull; Tracked Worldwide Dispatch</p>
        </div>
      </footer>
    );
  }

  return (
    <footer className="bg-[#F3ECE1] dark:bg-[#0B0D13] text-[#494540] dark:text-gray-300 px-4 sm:px-6 pt-16 sm:pt-20 pb-10 border-t border-[#C67D00]/25 dark:border-[#FCA600]/20 transition-colors duration-500 font-sans">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-8">
        {/* Column 1: Brand Identity — Spans 4 columns */}
        <div className="md:col-span-4">
          <Link href="/" className="group flex items-center gap-3 w-max">
            <div className="relative w-12 h-12 rounded-xl bg-white dark:bg-[#141822] border border-[#C67D00]/30 dark:border-[#FCA600]/30 p-1.5 transition-transform duration-300 group-hover:scale-105 shadow-xs">
              <Image
                src="/newlogo.png"
                alt="Gearters Sports Logo"
                fill
                sizes="48px"
                className="object-contain p-0.5"
              />
            </div>
            <div>
              <h2 className="font-editorial font-bold text-2xl tracking-[0.08em] text-[#18181B] dark:text-white uppercase leading-none">
                Gearters{" "}
                <span className="italic font-semibold text-[#C67D00] dark:text-[#FCA600]">
                  Sports
                </span>
              </h2>
              <span className="text-[9px] uppercase tracking-[0.24em] text-[#78716C] dark:text-gray-400 font-semibold mt-1 block">
                Custom Combat Gear Factory
              </span>
            </div>
          </Link>

          <p className="text-xs leading-relaxed text-[#494540] dark:text-gray-300 mt-5 max-w-sm font-normal tracking-wide">
            Manufacturer &amp; global exporter of world-class custom boxing gloves, MMA
            equipment, protective gear, and combat sportswear with full private-label
            customization and worldwide express shipping.
          </p>

          {/* Circular Social Action Buttons */}
          <div className="flex gap-3.5 mt-6">
            <Link
              href="https://www.facebook.com/share/16oHMtQQQS/?mibextid=wwXIfr"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Gearters Sports Facebook"
              className="w-9 h-9 rounded-full border border-[#C67D00]/30 dark:border-white/15 bg-white dark:bg-[#141822] flex items-center justify-center text-[#18181B] dark:text-white hover:bg-[#C67D00] dark:hover:bg-[#FCA600] hover:text-white dark:hover:text-black hover:border-[#C67D00] dark:hover:border-[#FCA600] transition-all duration-300 shadow-xs"
            >
              <FaFacebookF size={13} />
            </Link>

            <Link
              href="https://www.instagram.com/gearterssports4"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Gearters Sports Instagram"
              className="w-9 h-9 rounded-full border border-[#C67D00]/30 dark:border-white/15 bg-white dark:bg-[#141822] flex items-center justify-center text-[#18181B] dark:text-white hover:bg-[#C67D00] dark:hover:bg-[#FCA600] hover:text-white dark:hover:text-black hover:border-[#C67D00] dark:hover:border-[#FCA600] transition-all duration-300 shadow-xs"
            >
              <FaInstagram size={14} />
            </Link>

            <a
              href="https://wa.me/923279988069"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Gearters Sports WhatsApp"
              className="w-9 h-9 rounded-full border border-[#C67D00]/30 dark:border-white/15 bg-white dark:bg-[#141822] flex items-center justify-center text-[#18181B] dark:text-white hover:bg-[#C67D00] dark:hover:bg-[#FCA600] hover:text-white dark:hover:text-black hover:border-[#C67D00] dark:hover:border-[#FCA600] transition-all duration-300 shadow-xs"
            >
              <FaWhatsapp size={15} />
            </a>
          </div>
        </div>

        {/* Column 2: Quick Links — Spans 2 columns */}
        <div className="md:col-span-2">
          <h3 className="text-[11px] uppercase tracking-[0.24em] text-[#18181B] dark:text-white font-bold mb-5">
            Quick Links
          </h3>
          <ul className="space-y-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#494540] dark:text-gray-300">
            <li>
              <Link
                href="/"
                className="hover:text-[#C67D00] dark:hover:text-[#FCA600] transition-colors"
              >
                Home
              </Link>
            </li>
            <li>
              <Link
                href="/products"
                className="hover:text-[#C67D00] dark:hover:text-[#FCA600] transition-colors"
              >
                Products
              </Link>
            </li>
            <li>
              <Link
                href="/blogs"
                className="hover:text-[#C67D00] dark:hover:text-[#FCA600] transition-colors"
              >
                Blog
              </Link>
            </li>
            <li>
              <Link
                href="/about"
                className="hover:text-[#C67D00] dark:hover:text-[#FCA600] transition-colors"
              >
                About Us
              </Link>
            </li>
            <li>
              <Link
                href="/faq"
                className="hover:text-[#C67D00] dark:hover:text-[#FCA600] transition-colors"
              >
                FAQs
              </Link>
            </li>
            <li>
              <Link
                href="/contact"
                className="hover:text-[#C67D00] dark:hover:text-[#FCA600] transition-colors"
              >
                Contact
              </Link>
            </li>
          </ul>
        </div>

        {/* Column 3: Collections — Spans 3 columns */}
        <div className="md:col-span-3">
          <h3 className="text-[11px] uppercase tracking-[0.24em] text-[#18181B] dark:text-white font-bold mb-5">
            Collections
          </h3>
          <div className="grid grid-cols-1 gap-4">
            {categories.length > 0 ? (
              categories.slice(0, 3).map((cat) => {
                const subs = Array.isArray(cat.subcategories) ? cat.subcategories : [];
                return (
                  <div key={cat.id}>
                    <Link
                      href={`/categoryproducts?category=${encodeURIComponent(cat.title)}`}
                      className="text-[#18181B] dark:text-white hover:text-[#C67D00] dark:hover:text-[#FCA600] transition-colors font-bold text-xs uppercase tracking-[0.14em]"
                    >
                      {cat.title}
                    </Link>
                    {subs.length > 0 && (
                      <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1">
                        {subs.slice(0, 3).map((subTitle) => (
                          <Link
                            key={subTitle}
                            href={`/categoryproducts?category=${encodeURIComponent(
                              cat.title
                            )}&subcategory=${encodeURIComponent(subTitle)}`}
                            className="text-[10px] font-medium uppercase tracking-wider text-[#78716C] dark:text-gray-400 hover:text-[#C67D00] dark:hover:text-[#FCA600] transition-colors"
                          >
                            {subTitle}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="space-y-2.5 text-xs font-semibold uppercase tracking-[0.14em]">
                <Link
                  href="/categoryproducts?category=Boxing%20Gloves"
                  className="block text-[#18181B] dark:text-white hover:text-[#C67D00] transition-colors"
                >
                  Boxing Gloves
                </Link>
                <Link
                  href="/categoryproducts?category=Head%20Gear"
                  className="block text-[#18181B] dark:text-white hover:text-[#C67D00] transition-colors"
                >
                  Head Gear
                </Link>
                <Link
                  href="/categoryproducts?category=Apparel"
                  className="block text-[#18181B] dark:text-white hover:text-[#C67D00] transition-colors"
                >
                  Fight Apparel
                </Link>
              </div>
            )}

            <Link
              href="/products"
              className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#C67D00] dark:text-[#FCA600] hover:underline pt-1 w-max"
            >
              Browse Complete Catalog &rarr;
            </Link>
          </div>
        </div>

        {/* Column 4: Head Office & B2B Contact — Spans 3 columns */}
        <div className="md:col-span-3">
          <h3 className="text-[11px] uppercase tracking-[0.24em] text-[#18181B] dark:text-white font-bold mb-5">
            Head Office
          </h3>
          <ul className="space-y-4 text-xs tracking-wide">
            <li className="flex items-start gap-3">
              <FaPhone
                className="mt-1 text-[#C67D00] dark:text-[#FCA600] shrink-0"
                size={12}
              />
              <div>
                <p className="text-[#78716C] dark:text-gray-400 text-[9px] font-bold uppercase tracking-[0.2em]">
                  WhatsApp Concierge
                </p>
                <a
                  href="https://wa.me/923279988069"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#18181B] dark:text-white hover:text-[#C67D00] dark:hover:text-[#FCA600] block font-semibold mt-0.5 transition-colors"
                >
                  +92 327 9988069
                </a>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <FaEnvelope
                className="mt-1 text-[#C67D00] dark:text-[#FCA600] shrink-0"
                size={12}
              />
              <div className="min-w-0">
                <p className="text-[#78716C] dark:text-gray-400 text-[9px] font-bold uppercase tracking-[0.2em]">
                  B2B Inquiries
                </p>
                <a
                  href="mailto:Info@gearterssports.com"
                  className="text-[#18181B] dark:text-white hover:text-[#C67D00] dark:hover:text-[#FCA600] font-semibold block mt-0.5 transition-colors break-all"
                >
                  Info@gearterssports.com
                </a>
                <a
                  href="mailto:Sportsgearters@gmail.com"
                  className="text-[#494540] dark:text-gray-300 hover:text-[#C67D00] dark:hover:text-[#FCA600] font-medium block mt-0.5 transition-colors break-all"
                >
                  Sportsgearters@gmail.com
                </a>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <FaMapMarkerAlt
                className="mt-1 text-[#C67D00] dark:text-[#FCA600] shrink-0"
                size={12}
              />
              <div>
                <p className="text-[#78716C] dark:text-gray-400 text-[9px] font-bold uppercase tracking-[0.2em]">
                  Global Manufacturing
                </p>
                <p className="text-[#18181B] dark:text-white font-semibold mt-0.5">
                  Sialkot, Pakistan &bull; Abu Dhabi, UAE
                </p>
              </div>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom Copyright & Policies Bar */}
      <div className="max-w-7xl mx-auto mt-14 pt-8 border-t border-[#C67D00]/20 dark:border-white/10 flex flex-col md:flex-row justify-between items-center gap-4">
        <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#78716C] dark:text-gray-400 text-center md:text-left">
          &copy; {new Date().getFullYear()} GEARTERS SPORTS &mdash; Bespoke Boxing &amp; Combat
          Gear. All Rights Reserved.
        </p>

        <div className="flex flex-wrap justify-center gap-6 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#78716C] dark:text-gray-400">
          <Link
            href="/privacy"
            className="hover:text-[#C67D00] dark:hover:text-[#FCA600] transition-colors"
          >
            Privacy Policy
          </Link>
          <Link
            href="/terms"
            className="hover:text-[#C67D00] dark:hover:text-[#FCA600] transition-colors"
          >
            Terms &amp; Conditions
          </Link>
        </div>
      </div>
    </footer>
  );
}
