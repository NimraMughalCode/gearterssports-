"use client";

import { Icon } from "@iconify/react";
import { Menu, X, ChevronDown, ArrowRight, ShoppingBag, User } from "lucide-react";
import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import ThemeToggle from "@/components/ThemeToggle";
import ProductsFlyout from "@/components/ProductsFlyout";
import { fetchCategories } from "@/ReduxToolkit/CategoriesSlice";
import { fetchProducts } from "@/ReduxToolkit/ProductsSlice";
import { openCart, selectCartCount } from "@/ReduxToolkit/CartSlice";
import { useStoreMode } from "@/context/StoreModeContext";
import { supabase } from "@/app/utils/supabaseClient";

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useDispatch();
  const isAdmin = pathname?.startsWith("/admin");

  const { categories = [], fetched: categoriesFetched } = useSelector(
    (state) => state.categories || {}
  );
  const { fetched: productsFetched } = useSelector((state) => state.products || {});
  const cartCount = useSelector(selectCartCount);
  const { isShopMode, shopHref, showcaseHref } = useStoreMode();

  const [scrolled, setScrolled] = useState(false);
  const [menuOpenPath, setMenuOpenPath] = useState(null);
  const [productsOpenPath, setProductsOpenPath] = useState(null);
  const [mobileProductsOpenPath, setMobileProductsOpenPath] = useState(null);
  const [customerEmail, setCustomerEmail] = useState(null);
  const closeTimerRef = useRef(null);

  useEffect(() => {
    if (isAdmin) return;
    let active = true;
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!active) return;
      if (!session?.user) {
        setCustomerEmail(null);
        return;
      }
      const { data: userData, error } = await supabase.auth.getUser();
      if (!active) return;
      if (error || !userData?.user) {
        await supabase.auth.signOut();
        if (active) setCustomerEmail(null);
        return;
      }
      setCustomerEmail(userData.user.email || null);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setCustomerEmail(session?.user?.email || null);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [isAdmin]);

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
              className={`inline-flex items-center gap-1 transition ${isProductsRoute || productsOpen
                ? "text-[#FCA600] font-semibold"
                : "hover:text-[#FCA600]"
                }`}
            >
              <span>Products</span>
              <ChevronDown
                size={14}
                className={`transition-transform duration-300 ${productsOpen ? "rotate-180" : "rotate-0"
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

        {/* Actions (Desktop: Shop Now / Account / Cart Bag + Social Icons) */}
        <div className="hidden md:flex items-center space-x-3" onMouseEnter={closeProductsFlyout}>
          {/* <ThemeToggle /> */}
          {/* 
          {isShopMode ? (
            <>
              {showcaseHref.startsWith("/") ? (
                <Link
                  href={showcaseHref}
                  className="text-xs font-semibold text-[#5E5241] hover:text-[#C67D00] transition px-3 py-1.5 rounded-full border border-[#E6D9C2] bg-white/80"
                  title="Switch to Custom Manufacturing B2B Site"
                >
                  Custom OEM
                </Link>
              ) : (
                <a
                  href={showcaseHref}
                  className="text-xs font-semibold text-[#5E5241] hover:text-[#C67D00] transition px-3 py-1.5 rounded-full border border-[#E6D9C2] bg-white/80"
                  title="Switch to Custom Manufacturing B2B Site"
                >
                  Custom OEM
                </a>
              )}

              <Link
                href={customerEmail ? "/account" : "/login"}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#18181B] hover:text-[#C67D00] transition px-3 py-1.5 rounded-full border border-[#E6D9C2] bg-white/90"
                title={customerEmail ? `Signed in as ${customerEmail}` : "Sign In or Track Orders"}
              >
                <User className="w-3.5 h-3.5 text-[#C67D00]" />
                <span>{customerEmail ? "Account" : "Sign In"}</span>
              </Link>

              <button
                type="button"
                onClick={() => dispatch(openCart())}
                className="relative inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#18181B] hover:bg-[#C67D00] text-white keep-white text-xs font-bold uppercase tracking-wider transition shadow-md cursor-pointer"
                aria-label="Open shopping cart"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Bag</span>
                {cartCount > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.5 min-w-[20px] rounded-full bg-[#FCA600] text-black text-[11px] font-extrabold leading-none text-center">
                    {cartCount}
                  </span>
                )}
              </button>
            </>
          ) : (
            <>
              <Link
                href={customerEmail ? "/account" : "/login"}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5E5241] hover:text-[#C67D00] transition px-3 py-1.5 rounded-full border border-[#E6D9C2] bg-white/80"
              >
                <User className="w-3.5 h-3.5 text-[#C67D00]" />
                <span>{customerEmail ? "Account" : "Sign In"}</span>
              </Link>

              {shopHref.startsWith("/") ? (
                <Link
                  href={shopHref}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#18181B] hover:bg-[#C67D00] text-white keep-white text-xs font-bold uppercase tracking-wider transition shadow-md"
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-[#FCA600]" />
                  <span>Shop Now</span>
                </Link>
              ) : (
                <a
                  href={shopHref}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#18181B] hover:bg-[#C67D00] text-white keep-white text-xs font-bold uppercase tracking-wider transition shadow-md"
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-[#FCA600]" />
                  <span>Shop Now</span>
                </a>
              )}
            </>
          )} */}

          <Link href="https://www.facebook.com/share/16oHMtQQQS/?mibextid=wwXIfr" target="_blank">
            <Icon icon="logos:facebook" width="26" height="26" className="hover:opacity-80 transition" />
          </Link>

          <Link href="https://www.instagram.com/gearterssports4" target="_blank">
            <Icon icon="skill-icons:instagram" width="26" height="26" className="hover:opacity-80 transition" />
          </Link>
        </div>

        {/* Mobile Actions: Account + Cart/Shop + Menu Hamburger */}
        <div className="md:hidden flex items-center space-x-2">
          {/* <ThemeToggle /> */}
          <Link
            href={customerEmail ? "/account" : "/login"}
            className="p-2 rounded-full border border-[#E6D9C2] bg-white text-[#18181B]"
            aria-label={customerEmail ? "My Account" : "Sign In"}
          >
            <User className="w-4 h-4 text-[#C67D00]" />
          </Link>
          {isShopMode ? (
            <button
              type="button"
              onClick={() => dispatch(openCart())}
              className="relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#18181B] text-white keep-white text-xs font-bold"
              aria-label="Open shopping cart"
            >
              <ShoppingBag className="w-4 h-4" />
              {cartCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#FCA600] text-black text-[10px] font-extrabold leading-none">
                  {cartCount}
                </span>
              )}
            </button>
          ) : shopHref.startsWith("/") ? (
            <Link
              href={shopHref}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#18181B] text-white keep-white text-[11px] font-bold uppercase tracking-wide"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#FCA600]" />
              <span>Shop</span>
            </Link>
          ) : (
            <a
              href={shopHref}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#18181B] text-white keep-white text-[11px] font-bold uppercase tracking-wide"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#FCA600]" />
              <span>Shop</span>
            </a>
          )}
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
      {
        productsOpen && (
          <div className="hidden md:block">
            <ProductsFlyout
              onClose={closeProductsFlyout}
              onMouseEnter={openProductsFlyout}
              onMouseLeave={scheduleCloseProductsFlyout}
            />
          </div>
        )
      }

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
                  className={`transition-transform duration-300 ${mobileProductsOpen ? "rotate-180" : "rotate-0"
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

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Link
            href={customerEmail ? "/account" : "/login"}
            onClick={closeMobileMenu}
            className="px-4 py-2 rounded-full border border-[#C67D00]/40 bg-white text-xs font-bold text-[#18181B]"
          >
            {customerEmail ? "My Account & Orders" : "Sign In via Email"}
          </Link>
          <Link
            href="/shop"
            onClick={closeMobileMenu}
            className="px-4 py-2 rounded-full bg-[#18181B] text-white keep-white text-xs font-bold"
          >
            Shop Ready Gear
          </Link>
        </div>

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
    </header >
  );
}
