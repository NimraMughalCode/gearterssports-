"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { supabase } from "@/app/utils/supabaseClient";
import { Icon } from "@iconify/react";
import toast from "react-hot-toast";

export default function AdminLoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [mode, setMode] = useState("login"); // "login" | "forgot" | "update-password"
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [checkingSession, setCheckingSession] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Check if user is already signed in as an admin or entering password recovery
  useEffect(() => {
    let active = true;

    async function checkExistingSession() {
      try {
        const params = new URLSearchParams(window.location.search);
        if (params.get("mode") === "update-password") {
          setMode("update-password");
          setCheckingSession(false);
          return;
        }

        const sessionRes = await Promise.race([
          supabase.auth.getSession(),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error("Session timeout")), 6000)
          ),
        ]);
        const session = sessionRes?.data?.session;

        if (session?.user) {
          const profileRes = await Promise.race([
            supabase
              .from("profiles")
              .select("role")
              .eq("id", session.user.id)
              .maybeSingle(),
            new Promise((_, reject) =>
              setTimeout(() => reject(new Error("Profile timeout")), 6000)
            ),
          ]);

          if (profileRes?.data?.role === "admin" && active) {
            router.replace("/admin");
            return;
          }
        }
      } catch (err) {
        console.warn("Session check error:", err);
      } finally {
        if (active) setCheckingSession(false);
      }
    }

    checkExistingSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setMode("update-password");
        setCheckingSession(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSubmitting(true);

    try {
      const cleanEmail = email.trim();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
        setErrorMsg(error.message || "Invalid email or password.");
        toast.error(error.message || "Invalid credentials");
        setSubmitting(false);
        return;
      }

      const userId = data?.user?.id;
      if (!userId) {
        setErrorMsg("Authentication failed. Please try again.");
        setSubmitting(false);
        return;
      }

      // Verify administrator role in public.profiles
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("id, email, full_name, role")
        .eq("id", userId)
        .maybeSingle();

      if (profileError) {
        await supabase.auth.signOut();
        const hint =
          profileError.message?.includes("profiles") || profileError.code === "42P01"
            ? "Database profiles table is not set up yet. Run supabase_admin_auth_rls.sql in Supabase SQL Editor."
            : profileError.message;
        setErrorMsg(hint);
        toast.error("Database role check failed");
        setSubmitting(false);
        return;
      }

      if (!profile || profile.role !== "admin") {
        await supabase.auth.signOut();
        const deniedMsg =
          "Access denied: This account does not have Administrator privileges.";
        setErrorMsg(deniedMsg);
        toast.error(deniedMsg);
        setSubmitting(false);
        return;
      }

      toast.success("Welcome back, Administrator!");
      router.replace("/admin");
    } catch (err) {
      console.error("Admin login error:", err);
      setErrorMsg("Unexpected error during sign in.");
      toast.error("Sign in failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    if (!email.trim()) {
      return setErrorMsg("Please enter your administrator email address.");
    }

    setSubmitting(true);
    try {
      const redirectTo = `${window.location.origin}/admin/login?mode=update-password`;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo,
      });
      if (error) throw error;
      toast.success("Password reset link sent! Check your inbox.");
      setMode("login");
    } catch (err) {
      const msg = err.message || "Could not send password reset email.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    if (newPassword.length < 8) {
      return setErrorMsg("Password must be at least 8 characters long.");
    }
    if (newPassword !== confirmPassword) {
      return setErrorMsg("Passwords do not match.");
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      toast.success("Password updated successfully! Please sign in.");
      await supabase.auth.signOut();
      setNewPassword("");
      setConfirmPassword("");
      setMode("login");
    } catch (err) {
      const msg = err.message || "Failed to update password.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-[#0A0C10] flex items-center justify-center text-yellow-400">
        <div className="flex flex-col items-center gap-3">
          <Icon icon="line-md:loading-loop" width="40" />
          <p className="text-sm font-semibold text-gray-400">
            Checking administrator session...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0C10] flex items-center justify-center p-4 sm:p-8 relative overflow-hidden">
      {/* Ambient Backdrop */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[420px] h-[420px] bg-yellow-500/10 rounded-full blur-3xl pointer-events-none" />
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-25 pointer-events-none"
        style={{
          backgroundSize: "40px 40px",
          backgroundImage:
            "linear-gradient(to right, rgba(252,166,0,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(252,166,0,0.06) 1px, transparent 1px)",
        }}
      />

      <div className="w-full max-w-md bg-[#11141D]/95 backdrop-blur-xl border border-yellow-500/25 rounded-2xl p-7 sm:p-9 shadow-2xl relative z-10 space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center p-3 bg-black rounded-2xl border border-yellow-500/35 shadow-lg shadow-yellow-500/10 mb-1">
            <Image
              src="/logo.svg"
              alt="Gearters Sports"
              width={54}
              height={54}
              className="h-12 w-auto"
            />
          </div>
          <h1 className="text-2xl font-black text-white tracking-wider">
            GEARTERS SPORTS
          </h1>
          <div className="flex items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow-500/10 border border-yellow-500/30 text-[10px] text-yellow-400 uppercase tracking-widest font-bold">
              <Icon icon="solar:shield-keyhole-bold" width="13" />
              {mode === "login"
                ? "Administrator Sign In"
                : mode === "forgot"
                ? "Reset Admin Password"
                : "Set New Password"}
            </span>
          </div>
        </div>

        {/* Inline Error Alert */}
        {errorMsg && (
          <div className="bg-red-500/10 border border-red-500/35 text-red-300 text-xs rounded-xl px-4 py-3 flex items-start gap-2.5 leading-relaxed">
            <Icon
              icon="solar:danger-triangle-bold"
              width="18"
              className="text-red-400 shrink-0 mt-0.5"
            />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Mode 1: Login Form */}
        {mode === "login" && (
          <form onSubmit={handleLogin} className="space-y-4 text-sm">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-gray-300">
                Admin Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="admin@gearterssports.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-black/60 border border-gray-700/80 rounded-xl px-4 py-3 text-white outline-none focus:border-yellow-400 transition pl-10"
                />
                <Icon
                  icon="solar:letter-bold"
                  className="absolute left-3.5 top-3.5 text-gray-500"
                  width="18"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-gray-300">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg("");
                    setMode("forgot");
                  }}
                  className="text-[11px] text-yellow-400/90 hover:text-yellow-300 transition font-medium"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-black/60 border border-gray-700/80 rounded-xl px-4 py-3 text-white outline-none focus:border-yellow-400 transition pl-10 pr-10"
                />
                <Icon
                  icon="solar:lock-password-bold"
                  className="absolute left-3.5 top-3.5 text-gray-500"
                  width="18"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3.5 top-3.5 text-gray-500 hover:text-gray-300 transition"
                >
                  <Icon
                    icon={showPassword ? "solar:eye-closed-bold" : "solar:eye-bold"}
                    width="18"
                  />
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-yellow-500 hover:bg-yellow-400 disabled:opacity-60 text-black font-extrabold py-3.5 rounded-xl transition shadow-lg shadow-yellow-500/20 flex items-center justify-center gap-2 mt-2 cursor-pointer"
            >
              {submitting ? (
                <Icon icon="line-md:loading-loop" width="20" />
              ) : (
                <>
                  <Icon icon="solar:login-2-bold" width="18" />
                  <span>Sign In to Admin Portal</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* Mode 2: Forgot Password Form */}
        {mode === "forgot" && (
          <form onSubmit={handleForgotPassword} className="space-y-4 text-sm">
            <p className="text-xs text-gray-400 leading-relaxed">
              Enter your registered administrator email address and we will send you a
              secure Supabase recovery link.
            </p>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-gray-300">
                Admin Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  placeholder="admin@gearterssports.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-black/60 border border-gray-700/80 rounded-xl px-4 py-3 text-white outline-none focus:border-yellow-400 transition pl-10"
                />
                <Icon
                  icon="solar:letter-bold"
                  className="absolute left-3.5 top-3.5 text-gray-500"
                  width="18"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-yellow-500 hover:bg-yellow-400 disabled:opacity-60 text-black font-extrabold py-3.5 rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting ? (
                <Icon icon="line-md:loading-loop" width="20" />
              ) : (
                <span>Send Recovery Email</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setErrorMsg("");
                setMode("login");
              }}
              className="w-full text-xs text-gray-400 hover:text-white py-2 transition"
            >
              &larr; Back to Sign In
            </button>
          </form>
        )}

        {/* Mode 3: Set New Password after Recovery */}
        {mode === "update-password" && (
          <form onSubmit={handleUpdatePassword} className="space-y-4 text-sm">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-gray-300">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                placeholder="At least 8 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full bg-black/60 border border-gray-700/80 rounded-xl px-4 py-3 text-white outline-none focus:border-yellow-400 transition"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-gray-300">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full bg-black/60 border border-gray-700/80 rounded-xl px-4 py-3 text-white outline-none focus:border-yellow-400 transition"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-yellow-500 hover:bg-yellow-400 disabled:opacity-60 text-black font-extrabold py-3.5 rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting ? (
                <Icon icon="line-md:loading-loop" width="20" />
              ) : (
                <span>Update Password</span>
              )}
            </button>
          </form>
        )}

        {/* Security Note & Return Link */}
        <div className="pt-4 border-t border-gray-800/80 flex flex-col items-center gap-2 text-center">
          <p className="text-[11px] text-gray-500">
            Protected by Supabase Auth &amp; Row-Level Security
          </p>
          <Link
            href="/"
            className="text-xs text-gray-400 hover:text-yellow-400 transition flex items-center gap-1"
          >
            <Icon icon="solar:arrow-left-linear" width="14" />
            Return to Website
          </Link>
        </div>
      </div>
    </div>
  );
}
