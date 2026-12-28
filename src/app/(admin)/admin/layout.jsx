"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Icon } from "@iconify/react";
import toast from "react-hot-toast";
import { useTheme } from "@/context/ThemeContext";
import { supabase } from "@/app/utils/supabaseClient";

export default function AdminLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const isLoginPage = pathname === "/admin/login";

  const [adminUser, setAdminUser] = useState(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Enforce Dark Theme on Admin portal, and restore Light Theme when leaving
  useEffect(() => {
    if (theme !== "dark") {
      setTheme("dark");
    }
    document.documentElement.classList.add("dark");
    document.documentElement.classList.remove("light");
    try {
      localStorage.setItem("gearters-theme", "dark");
    } catch {}

    return () => {
      document.documentElement.classList.remove("dark");
      document.documentElement.classList.add("light");
      try {
        localStorage.setItem("gearters-theme", "light");
      } catch {}
    };
  }, [theme, setTheme]);

  const verifyAdminSession = useCallback(async (session) => {
    if (!session?.user) {
      setAdminUser(null);
      return false;
    }

    const { data: profile, error } = await supabase
      .from("profiles")
      .select("id, email, full_name, role")
      .eq("id", session.user.id)
      .maybeSingle();

    if (error || !profile || profile.role !== "admin") {
      setAdminUser(null);
      return false;
    }

    setAdminUser(profile);
    return true;
  }, []);

  useEffect(() => {
    let active = true;
    let reverifyTimer = null;

    async function runVerification(session) {
      const isAdmin = await Promise.race([
        verifyAdminSession(session),
        new Promise((resolve) => setTimeout(() => resolve(false), 8000)),
      ]);
      if (!active) return;

      if (!isAdmin && !isLoginPage) {
        router.replace("/admin/login");
      }
    }

    async function initAuth() {
      try {
        const sessionRes = await Promise.race([
          supabase.auth.getSession(),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error("Session check timeout")), 8000)
          ),
        ]);

        const session = sessionRes?.data?.session || null;
        await runVerification(session);
      } catch (err) {
        console.error("Auth check failed:", err);
        if (active && !isLoginPage) {
          setAdminUser(null);
          router.replace("/admin/login");
        }
      } finally {
        if (active) setIsCheckingAuth(false);
      }
    }

    initAuth();

    // Defer async profile queries outside onAuthStateChange callback so Supabase Web Lock never deadlocks
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;

      if (event === "SIGNED_OUT" || !session) {
        setAdminUser(null);
        if (!isLoginPage) {
          router.replace("/admin/login");
        }
        return;
      }

      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
        if (reverifyTimer) clearTimeout(reverifyTimer);
        reverifyTimer = setTimeout(() => {
          if (active) {
            runVerification(session).finally(() => {
              if (active) setIsCheckingAuth(false);
            });
          }
        }, 0);
      }
    });

    return () => {
      active = false;
      if (reverifyTimer) clearTimeout(reverifyTimer);
      subscription.unsubscribe();
    };
  }, [isLoginPage, router, verifyAdminSession]);

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      setAdminUser(null);
      toast.success("Logged out successfully");
      router.replace("/admin/login");
    } catch (err) {
      toast.error("Error signing out");
    }
  };

  // Render the dedicated /admin/login route without admin sidebar chrome
  if (isLoginPage) {
    return <>{children}</>;
  }

  const navLinks = [
    {
      name: "Dashboard",
      href: "/admin",
      icon: "solar:widget-bold",
      exact: true,
    },
    {
      name: "Categories",
      href: "/admin/categories",
      icon: "solar:folder-with-files-bold",
    },
    {
      name: "Products",
      href: "/admin/products",
      icon: "solar:box-minimalistic-bold",
    },
    {
      name: "Customer Orders",
      href: "/admin/orders",
      icon: "solar:bag-check-bold",
    },
    {
      name: "Portfolio Videos",
      href: "/admin/portfolio",
      icon: "solar:clapperboard-play-bold",
    },
    {
      name: "Testimonials",
      href: "/admin/testimonials",
      icon: "solar:chat-round-video-bold",
    },
    {
      name: "Blogs / Articles",
      href: "/admin/blogs",
      icon: "solar:document-text-bold",
    },
    {
      name: "Email Campaigns",
      href: "/admin/campaigns",
      icon: "solar:letter-bold",
    },
  ];

  const isLinkActive = (link) => {
    if (link.exact) {
      return pathname === link.href;
    }
    return pathname === link.href || pathname.startsWith(`${link.href}/`);
  };

  // Show loader while checking Supabase Auth session or redirecting to /admin/login
  if (isCheckingAuth || !adminUser) {
    return (
      <div className="min-h-screen bg-[#0E1117] flex items-center justify-center text-yellow-400 py-12">
        <div className="flex flex-col items-center gap-3">
          <Icon icon="line-md:loading-loop" width="40" />
          <p className="text-sm font-semibold text-gray-400">
            {isCheckingAuth
              ? "Verifying administrator session..."
              : "Redirecting to Admin Login..."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="dark min-h-screen bg-[#0E1117] flex flex-col lg:flex-row text-gray-200">
      {/* Mobile Top Header */}
      <div className="lg:hidden flex items-center justify-between p-4 bg-[#0B0D13] border-b border-gray-800 sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <Image src="/logo.svg" alt="Gearters Sports" width={32} height={32} className="h-8 w-auto" />
          <span className="font-extrabold text-white text-sm tracking-wide">Gearters Admin</span>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-lg bg-gray-800 text-yellow-400 focus:outline-none"
        >
          <Icon icon={mobileMenuOpen ? "mdi:close" : "mdi:menu"} width="22" />
        </button>
      </div>

      {/* Sidebar (Desktop Persistent + Mobile Drawer) */}
      <aside
        className={`fixed lg:sticky top-0 left-0 h-screen w-64 bg-[#0B0D13] border-r border-gray-800/80 flex flex-col justify-between z-50 transition-transform duration-300 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Brand Header */}
        <div className="p-6 border-b border-gray-850">
          <Link href="/admin" className="flex items-center gap-3 group">
            <div className="p-2 bg-black rounded-xl border border-yellow-500/40 group-hover:border-yellow-400 transition shadow-md shadow-yellow-500/10">
              <Image src="/logo.svg" alt="Gearters Sports" width={34} height={34} className="h-8 w-auto" />
            </div>
            <div>
              <div className="font-black text-white text-sm tracking-wider">GEARTERS SPORTS</div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[10px] text-yellow-400 font-bold uppercase tracking-wider">Admin Panel</span>
                <span className="text-[9px] px-1.5 py-0.2 bg-yellow-500/20 text-yellow-300 font-extrabold rounded">RLS</span>
              </div>
            </div>
          </Link>
        </div>

        {/* Navigation Menu */}
        <div className="flex-1 px-3 py-6 space-y-1.5 overflow-y-auto">
          <div className="px-3 pb-2 text-[10px] font-bold text-gray-500 uppercase tracking-widest">Navigation</div>
          {navLinks.map((link) => {
            const active = isLinkActive(link);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold transition group ${
                  active
                    ? "bg-yellow-500/15 text-yellow-400 border border-yellow-500/30 shadow-md shadow-yellow-500/5 font-bold"
                    : "text-gray-400 hover:text-white hover:bg-gray-850/60"
                }`}
              >
                <Icon
                  icon={link.icon}
                  width="20"
                  className={active ? "text-yellow-400" : "text-gray-500 group-hover:text-yellow-400 transition"}
                />
                <span className="flex-1">{link.name}</span>
                {active && <span className="w-1.5 h-1.5 rounded-full bg-yellow-400"></span>}
              </Link>
            );
          })}
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-gray-850 space-y-2.5 bg-black/20">
          {/* Active Admin Identity Card */}
          <div className="px-3 py-2 rounded-xl bg-gray-900/80 border border-gray-800/90 flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-yellow-500/15 border border-yellow-500/40 text-yellow-400 flex items-center justify-center shrink-0">
              <Icon icon="solar:shield-user-bold" width="15" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold text-white truncate">
                {adminUser.full_name || "Administrator"}
              </p>
              <p className="text-[10px] text-gray-400 truncate">{adminUser.email}</p>
            </div>
          </div>

          <Link
            href="/"
            target="_blank"
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold text-gray-400 hover:text-white hover:bg-gray-850 transition"
          >
            <span className="flex items-center gap-2">
              <Icon icon="solar:arrow-right-up-linear" width="16" className="text-yellow-400" /> View Storefront
            </span>
            <Icon icon="mdi:open-in-new" width="14" className="text-gray-500" />
          </Link>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-red-400 hover:bg-red-500/15 transition border border-red-500/20 cursor-pointer"
          >
            <Icon icon="solar:logout-2-bold" width="16" /> Log Out
          </button>
        </div>
      </aside>

      {/* Backdrop for mobile drawer */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 lg:hidden"
        ></div>
      )}

      {/* Main Page Area */}
      <main className="flex-1 px-5 sm:px-8 lg:px-12 pt-8 sm:pt-10 lg:pt-12 pb-24 max-w-7xl mx-auto w-full overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
