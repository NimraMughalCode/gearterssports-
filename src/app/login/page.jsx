"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/app/utils/supabaseClient";
import EmailOtpAuthCard from "@/components/EmailOtpAuthCard";
import { useStoreMode } from "@/context/StoreModeContext";
import { ArrowLeft, ShoppingBag, ShieldCheck } from "lucide-react";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[70vh] flex items-center justify-center text-sm text-[#6B5E4C]">
          Loading sign-in...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect") || "/account";
  const prefillEmail = searchParams.get("email") || "";
  const { shopHomePath } = useStoreMode();

  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!active) return;
      if (session?.user) {
        router.replace(redirectTarget);
        return;
      }
      setChecking(false);
    });
    return () => {
      active = false;
    };
  }, [router, redirectTarget]);

  if (checking) {
    return (
      <div className="min-h-[75vh] bg-[#FAF7F2] flex items-center justify-center">
        <p className="text-sm text-[#6B5E4C] font-medium">
          Checking session...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-[85vh] bg-[#FAF7F2] text-[#18181B] py-12 px-4 sm:px-6 flex flex-col items-center justify-center">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href={shopHomePath}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5E5241] hover:text-[#C67D00] transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Shop
          </Link>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C67D00]">
            <ShoppingBag className="w-3.5 h-3.5" />
            Gearters Account
          </span>
        </div>

        <EmailOtpAuthCard
          initialEmail={prefillEmail}
          title="Sign In via Email OTP"
          subtitle="Track your active orders, saved shipping address, and invoices with a secure 6-digit email code — no password needed."
          onVerified={() => {
            router.replace(redirectTarget);
          }}
        />

        <div className="flex items-center justify-center gap-2 text-xs text-[#78716C]">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>New customers get an account automatically upon verification.</span>
        </div>
      </div>
    </div>
  );
}
