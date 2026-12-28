"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/app/utils/supabaseClient";
import { Mail, KeyRound, ArrowRight, CheckCircle2, RefreshCw, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";

/**
 * Passwordless Email OTP Authentication Card.
 * Used on both /login (Customer Account sign-in) and Step 1 of /checkout
 * to automatically create or sign into a customer's account with a 6-digit OTP.
 */
export default function EmailOtpAuthCard({
  onVerified,
  title = "Sign In or Create Account",
  subtitle = "Enter your email address and we'll send a one-time 6-digit code. New shoppers get an account automatically.",
  compact = false,
  initialEmail = "",
  redirectPath = "/account",
}) {
  const [step, setStep] = useState("email"); // "email" | "otp"
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const sendOtpCode = async (e) => {
    if (e) e.preventDefault();
    setErrorMsg("");

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      const origin =
        typeof window !== "undefined" ? window.location.origin : "";
      const cleanRedirect = redirectPath.startsWith("/")
        ? redirectPath
        : `/${redirectPath}`;
      const emailRedirectTo = origin ? `${origin}${cleanRedirect}` : undefined;

      const { error } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: {
          shouldCreateUser: true,
          ...(emailRedirectTo ? { emailRedirectTo } : {}),
        },
      });

      if (error) {
        setErrorMsg(error.message || "Could not send verification code.");
        toast.error(error.message || "Failed to send OTP");
        return;
      }

      setEmail(cleanEmail);
      setStep("otp");
      setCooldown(60);
      toast.success(`Verification code sent to ${cleanEmail}`);
    } catch (err) {
      setErrorMsg(err?.message || "Unexpected error while sending OTP.");
    } finally {
      setLoading(false);
    }
  };

  const verifyOtpCode = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    const cleanToken = otp.replace(/\s+/g, "").trim();
    if (cleanToken.length < 6) {
      setErrorMsg("Please enter the 6-digit code from your email.");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: cleanToken,
        type: "email",
      });

      if (error) {
        setErrorMsg(error.message || "Invalid or expired code. Please try again.");
        toast.error("Invalid or expired code");
        return;
      }

      toast.success("Email verified! Welcome to Gearters.");
      if (onVerified) {
        await onVerified(data?.session || { user: data?.user });
      }
    } catch (err) {
      setErrorMsg(err?.message || "Verification failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`bg-white border border-[#E6D9C2] rounded-2xl ${
        compact ? "p-5 sm:p-6" : "p-6 sm:p-8 shadow-lg"
      }`}
    >
      <div className="mb-5">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FCA600]/12 border border-[#C67D00]/25 text-[#C67D00] text-[10px] font-bold uppercase tracking-[0.18em] mb-2.5">
          <ShieldCheck className="w-3.5 h-3.5" />
          Passwordless Email OTP
        </div>
        <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#18181B]">
          {title}
        </h2>
        <p className="text-xs sm:text-sm text-[#6B5E4C] mt-1.5 leading-relaxed">
          {subtitle}
        </p>
      </div>

      {errorMsg && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
          {errorMsg}
        </div>
      )}

      {step === "email" ? (
        <form onSubmit={sendOtpCode} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#494540] mb-1.5">
              Email Address *
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#C67D00] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#FAF7F2] border border-[#DDD0BA] text-sm text-[#18181B] placeholder:text-[#9A8D78] focus:outline-none focus:border-[#C67D00]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-6 rounded-full bg-[#18181B] hover:bg-[#C67D00] disabled:opacity-60 text-white keep-white text-xs font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-2 transition shadow-md cursor-pointer"
          >
            {loading ? (
              <span>Sending Verification Code...</span>
            ) : (
              <>
                <span>Send 6-Digit Code</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      ) : (
        <form onSubmit={verifyOtpCode} className="space-y-4">
          <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E6D9C2] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] text-[#78716C] uppercase font-semibold tracking-wider">
                Code Sent To
              </p>
              <p className="text-sm font-bold text-[#18181B] truncate">{email}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setOtp("");
                setErrorMsg("");
              }}
              className="text-xs font-semibold text-[#C67D00] hover:underline shrink-0 cursor-pointer"
            >
              Change
            </button>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#494540] mb-1.5">
              Enter 6-Digit Verification Code *
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-[#C67D00] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={8}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ""))}
                placeholder="123456"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#FAF7F2] border border-[#DDD0BA] text-lg font-mono tracking-[0.35em] font-bold text-[#18181B] placeholder:text-[#B9AD98] focus:outline-none focus:border-[#C67D00]"
              />
            </div>
            <p className="text-[11px] text-[#78716C] mt-1.5">
              Check your inbox (and spam folder) for your 6-digit code from Gearters Sports.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-6 rounded-full bg-[#18181B] hover:bg-[#C67D00] disabled:opacity-60 text-white keep-white text-xs font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-2 transition shadow-md cursor-pointer"
          >
            {loading ? (
              <span>Verifying Code...</span>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 text-[#FCA600]" />
                <span>Verify & Continue</span>
              </>
            )}
          </button>

          <div className="flex items-center justify-between pt-1 text-xs">
            <span className="text-[#78716C]">Didn&apos;t receive the code?</span>
            <button
              type="button"
              disabled={cooldown > 0 || loading}
              onClick={() => sendOtpCode()}
              className="inline-flex items-center gap-1.5 font-semibold text-[#C67D00] disabled:text-[#A39886] hover:underline cursor-pointer disabled:cursor-not-allowed"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend Code"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
