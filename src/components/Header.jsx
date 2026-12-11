"use client";

import { Icon } from "@iconify/react";
import { Menu, X, ChevronDown, ArrowRight } from "lucide-react";
import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import ThemeToggle from "@/components/ThemeToggle";
import ProductsFlyout from "@/components/ProductsFlyout";
import { fetchCategories } from "@/ReduxToolkit/CategoriesSlice";
import { fetchProducts } from "@/ReduxToolkit/ProductsSlice";

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useDispatch();
  const isAdmin = pathname?.startsWith("/admin");

  const { categories = [], fetched: categoriesFetched } = useSelector(
    (state) => state.categories || {}
  );
  const { fetched: productsFetched } = useSelector((state) => state.products || {});

  const [scrolled, setScrolled] = useState(false);
  const [menuOpenPath, setMenuOpenPath] = useState(null);
  const [productsOpenPath, setProductsOpenPath] = useState(null);
  const [mobileProductsOpenPath, setMobileProductsOpenPath] = useState(null);
  const closeTimerRef = useRef(null);

  // Derive open states against current pathname so route navigation automatically closes menus
  const menuOpen = menuOpenPath === pathname;
  const productsOpen = productsOpenPath === pathname;
  const mobileProductsOpen = mobileProductsOpenPath === pathname;

  useEffect(() => {
    if (isAdmin) return;
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, [isAdmin]);

  // Preload categories & products for the header flyout on every storefront route
  useEffect(() => {
    if (isAdmin) return;
    if (!categoriesFetched) dispatch(fetchCategories());
    if (!productsFetched) dispatch(fetchProducts());
  }, [isAdmin, dispatch, categoriesFetched, productsFetched]);

  // Dismiss flyout on Escape key
  useEffect(() => {
    if (!productsOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setProductsOpenPath(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [productsOpen]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  if (isAdmin) return null;

  const openProductsFlyout = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setProductsOpenPath(pathname);
  };

  const scheduleCloseProductsFlyout = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setProductsOpenPath(null);
    }, 160);
  };

  const closeProductsFlyout = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setProductsOpenPath(null);
  };

  const toggleMobileMenu = () => {
    setMenuOpenPath((prev) => (prev === pathname ? null : pathname));
  };

  const closeMobileMenu = () => {
    setMenuOpenPath(null);
    setMobileProductsOpenPath(null);
  };

  const handleScrollTo = (sectionId) => {
    if (pathname === "/") {
      const section = document.getElementById(sectionId);
      if (section) {
        section.scrollIntoView({ behavior: "smooth" });
      }
    } else {
      router.push(`/#${sectionId}`);
    }
  };

  const isProductsRoute =
    pathname === "/products" ||
    pathname?.startsWith("/products/") ||
    pathname === "/categoryproducts" ||
    pathname?.startsWith("/productview");

  return (
    <header
      className={`fixed top-0 left-0 w-full z-50 transition-all duration-500
      ${scrolled ? "dark:bg-black/80 bg-[#FAF7F2]/90 backdrop-blur-md shadow-lg h-[90px]" : "dark:bg-black bg-[#FAF7F2] h-[90px]"}
      py-2 px-4 sm:px-6`}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between h-full">
        {/* Logo */}
        <div className="flex items-center space-x-2">
          <Link href="/" onMouseEnter={closeProductsFlyout}>
            <Image src="/newlogo.png" alt="Gearters Logo" width={70} height={70} />
          </Link>
        </div>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center space-x-8 font-medium text-sm">
          <Link
            href="/"
            onMouseEnter={closeProductsFlyout}
            className={`${pathname === "/" ? "text-[#FCA600] font-semibold" : "hover:text-[#FCA600]"} transition`}
          >
            Home
          </Link>

          {/* Products link with hover bridge & Mega-Menu Flyout trigger */}
          <div
            onMouseEnter={openProductsFlyout}
            onMouseLeave={scheduleCloseProductsFlyout}
            className="relative flex items-center py-6 -my-6"
          >
            <Link
              href="/products"
              onFocus={openProductsFlyout}
              onClick={closeProductsFlyout}
              aria-expanded={productsOpen}
              aria-haspopup="true"
              className={`inline-flex items-center gap-1 transition ${
                isProductsRoute || productsOpen
                  ? "text-[#FCA600] font-semibold"
                  : "hover:text-[#FCA600]"
              }`}
            >
              <span>Products</span>
              <ChevronDown
                size={14}
                className={`transition-transform duration-300 ${
                  productsOpen ? "rotate-180" : "rotate-0"
                }`}
              />
            </Link>
          </div>

          <Link
            href="/blogs"
            onMouseEnter={closeProductsFlyout}
            className={`${pathname?.startsWith("/blogs") ? "text-[#FCA600] font-semibold" : "hover:text-[#FCA600]"} transition`}
          >
            Blog
          </Link>
          <Link
            href="/about"
            onMouseEnter={closeProductsFlyout}
            className={`${pathname === "/about" ? "text-[#FCA600] font-semibold" : "hover:text-[#FCA600]"} transition`}
          >
            About Us
          </Link>
          <Link
            href="/faq"
            onMouseEnter={closeProductsFlyout}
            className={`${pathname === "/faq" ? "text-[#FCA600] font-semibold" : "hover:text-[#FCA600]"} transition`}
          >
            FAQ
          </Link>
          <Link
            href="/contact"
            onMouseEnter={closeProductsFlyout}
            className={`${pathname === "/contact" ? "text-[#FCA600] font-semibold" : "hover:text-[#FCA600]"} transition`}
          >
            Contact
          </Link>
        </nav>

        {/* Actions (Desktop: Social Icons + Theme Toggle) */}
        <div className="hidden md:flex items-center space-x-4" onMouseEnter={closeProductsFlyout}>
          {/* <ThemeToggle /> */}

          <Link href="https://www.facebook.com/share/16oHMtQQQS/?mibextid=wwXIfr" target="_blank">
            <Icon icon="logos:facebook" width="26" height="26" className="hover:opacity-80 transition" />
          </Link>

          <Link href="https://www.instagram.com/gearterssports4" target="_blank">
            <Icon icon="skill-icons:instagram" width="26" height="26" className="hover:opacity-80 transition" />
          </Link>
        </div>

        {/* Mobile Actions: Theme Toggle + Menu Hamburger */}
        <div className="md:hidden flex items-center space-x-3">
          {/* <ThemeToggle /> */}
          <button
            onClick={toggleMobileMenu}
            className="p-2 rounded-md z-[60] text-current"
            aria-label="Toggle navigation menu"
          >
            {menuOpen ? <X size={26} /> : <Menu size={26} />}
          </button>
        </div>
      </div>

      {/* Desktop Products Hover Flyout Mega-Menu */}
      {productsOpen && (
        <div className="hidden md:block">
          <ProductsFlyout
            onClose={closeProductsFlyout}
            onMouseEnter={openProductsFlyout}
            onMouseLeave={scheduleCloseProductsFlyout}
          />
        </div>
      )}

      {/* Mobile Menu Drawer */}
      <nav
        className={`md:hidden fixed top-[90px] left-0 w-full max-h-[calc(100vh-90px)] overflow-y-auto dark:bg-black/95 bg-[#FAF7F2]/95 backdrop-blur-md z-40 border-b border-[#FCA600]/20
        flex flex-col items-center space-y-5 py-8 px-6 transition-all duration-300 shadow-xl
        ${menuOpen ? "block animate-fade-in-down" : "hidden"}`}
      >
        <Link
          href="/"
          onClick={closeMobileMenu}
          className={`${pathname === "/" ? "text-[#FCA600] font-semibold" : "hover:text-[#FCA600]"} text-base`}
        >
          Home
        </Link>

        {/* Mobile Products + Expandable Categories */}
        <div className="w-full max-w-sm flex flex-col items-center">
          <div className="flex items-center justify-center gap-2">
            <Link
              href="/products"
              onClick={closeMobileMenu}
              className={`${isProductsRoute ? "text-[#FCA600] font-semibold" : "hover:text-[#FCA600]"} text-base`}
            >
              Products
            </Link>
            {categories.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setMobileProductsOpenPath((prev) => (prev === pathname ? null : pathname))
                }
                aria-label="Toggle product categories"
                className="p-1.5 rounded-full border border-[#FCA600]/30 text-[#C67D00] dark:text-[#FCA600]"
              >
                <ChevronDown
                  size={15}
                  className={`transition-transform duration-300 ${
                    mobileProductsOpen ? "rotate-180" : "rotate-0"
                  }`}
                />
              </button>
            )}
          </div>

          {mobileProductsOpen && categories.length > 0 && (
            <div className="w-full mt-3 space-y-2 p-3 rounded-2xl bg-white/80 dark:bg-white/5 border border-[#C67D00]/20">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/categoryproducts?category=${encodeURIComponent(cat.title)}`}
                  onClick={closeMobileMenu}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FAF7F2] dark:bg-[#141822] border border-[#C67D00]/15 text-xs font-semibold text-[#18181B] dark:text-white hover:border-[#FCA600]"
                >
                  <span>{cat.title}</span>
                  <ArrowRight size={13} className="text-[#FCA600]" />
                </Link>
              ))}
              <Link
                href="/products"
                onClick={closeMobileMenu}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FCA600] text-black text-xs font-bold"
              >
                <span>Browse All Products</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          )}
        </div>

        <Link
          href="/blogs"
          onClick={closeMobileMenu}
          className={`${pathname?.startsWith("/blogs") ? "text-[#FCA600] font-semibold" : "hover:text-[#FCA600]"} text-base`}
        >
          Blog
        </Link>

        <Link
          href="/about"
          onClick={closeMobileMenu}
          className={`${pathname === "/about" ? "text-[#FCA600] font-semibold" : "hover:text-[#FCA600]"} text-base`}
        >
          About Us
        </Link>

        <Link
          href="/faq"
          onClick={closeMobileMenu}
          className={`${pathname === "/faq" ? "text-[#FCA600] font-semibold" : "hover:text-[#FCA600]"} text-base`}
        >
          FAQ
        </Link>

        <Link
          href="/contact"
          onClick={closeMobileMenu}
          className={`${pathname === "/contact" ? "text-[#FCA600] font-semibold" : "hover:text-[#FCA600]"} text-base`}
        >
          Contact
        </Link>

        {/* Social Icons */}
        <div className="flex items-center space-x-6 pt-2">
          <Link href="https://www.facebook.com/share/16oHMtQQQS/?mibextid=wwXIfr" target="_blank">
            <Icon icon="logos:facebook" width="30" height="30" className="hover:opacity-80 transition" />
          </Link>

          <Link href="https://www.instagram.com/gearterssports4" target="_blank">
            <Icon icon="skill-icons:instagram" width="30" height="30" className="hover:opacity-80 transition" />
          </Link>
        </div>
      </nav>
    </header>
  );
}
