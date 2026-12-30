"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useDispatch } from "react-redux";
import { clearCart } from "@/ReduxToolkit/CartSlice";
import { useStoreMode } from "@/context/StoreModeContext";
import {
  CheckCircle2,
  Package,
  ShoppingBag,
  ArrowRight,
  AlertCircle,
  Loader2,
} from "lucide-react";

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[80vh] bg-[#FAF7F2] flex items-center justify-center text-sm text-[#6B5E4C]">
          Confirming your Stripe payment...
        </div>
      }
    >
      <SuccessContent />
    </Suspense>
  );
}

function SuccessContent() {
  const searchParams = useSearchParams();
  const dispatch = useDispatch();
  const { shopHomePath } = useStoreMode();

  const sessionId = searchParams.get("session_id");
  const urlOrderNumber = searchParams.get("order") || "";

  const [verifying, setVerifying] = useState(true);
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let active = true;

    async function verifyPayment() {
      if (!sessionId) {
        setErrorMsg("Missing Stripe session ID.");
        setVerifying(false);
        return;
      }

      try {
        const res = await fetch("/api/stripe/verify-session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }),
        });

        const data = await res.json();
        if (!active) return;

        if (!res.ok) {
          setErrorMsg(data.error || "Could not verify payment.");
          setVerifying(false);
          return;
        }

        setResult(data);

        if (data.paid) {
          dispatch(clearCart());

          // Send confirmation emails non-blockingly only if verify-session newly confirmed it (avoid duplicate webhook email)
          if (data.newlyConfirmed && data.order) {
            fetch("/api/orders/notify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                order: data.order,
                items: data.order.order_items || [],
              }),
            }).catch(() => {});
          }
        }
      } catch (err) {
        if (active) {
          setErrorMsg(err?.message || "Payment verification error.");
        }
      } finally {
        if (active) setVerifying(false);
      }
    }

    verifyPayment();
    return () => {
      active = false;
    };
  }, [sessionId, dispatch]);

  if (verifying) {
    return (
      <div className="min-h-[80vh] bg-[#FAF7F2] text-[#18181B] flex flex-col items-center justify-center px-4 text-center">
        <Loader2 className="w-10 h-10 text-[#C67D00] animate-spin mb-4" />
        <h1 className="font-editorial text-2xl sm:text-3xl font-bold">
          Confirming your Stripe payment...
        </h1>
        <p className="text-sm text-[#6B5E4C] mt-2">
          Please wait a moment while we finalize your order.
        </p>
      </div>
    );
  }

  if (errorMsg || !result?.paid) {
    return (
      <div className="min-h-[80vh] bg-[#FAF7F2] text-[#18181B] flex flex-col items-center justify-center px-4 text-center">
        <div className="max-w-md w-full bg-white border border-red-200 rounded-2xl p-8 shadow-sm space-y-4">
          <AlertCircle className="w-10 h-10 text-red-600 mx-auto" />
          <h1 className="font-editorial text-2xl font-bold">
            Payment Not Confirmed Yet
          </h1>
          <p className="text-sm text-[#6B5E4C]">
            {errorMsg ||
              "We could not verify completion of this Stripe checkout session."}
          </p>
          <div className="flex flex-wrap gap-3 justify-center pt-2">
            <Link
              href="/checkout"
              className="px-6 py-3 rounded-full bg-[#18181B] text-white keep-white text-xs font-bold uppercase tracking-wider"
            >
              Return to Checkout
            </Link>
            <Link
              href="/account"
              className="px-6 py-3 rounded-full border border-[#D8CBB4] text-xs font-bold uppercase tracking-wider"
            >
              Check My Orders
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const confirmedOrderNo = result.orderNumber || urlOrderNumber;

  return (
    <div className="min-h-[85vh] bg-[#FAF7F2] text-[#18181B] flex flex-col items-center justify-center px-4 py-14">
      <div className="max-w-lg w-full bg-white border border-[#E6D9C2] rounded-3xl p-8 sm:p-10 text-center shadow-lg space-y-5">
        <div className="w-16 h-16 rounded-full bg-emerald-100 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-9 h-9" />
        </div>

        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-700">
            Payment Successful via Stripe
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold">
            Thank You for Your Order!
          </h1>
        </div>

        {confirmedOrderNo && (
          <div className="inline-block px-4 py-2 rounded-full bg-[#FAF7F2] border border-[#E6D9C2] text-xs font-mono font-bold text-[#18181B]">
            Order #{confirmedOrderNo}
          </div>
        )}

        <p className="text-sm text-[#6B5E4C] leading-relaxed">
          Your payment has been received and we&apos;ve emailed your confirmation with a
          direct <strong>Track Your Order</strong> link. Verify your email with a quick 6-digit
          code anytime to view live fulfillment &amp; courier tracking.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Link
            href={`/account?order=${encodeURIComponent(confirmedOrderNo)}&success=1${
              result.customerEmail
                ? `&email=${encodeURIComponent(result.customerEmail)}`
                : ""
            }`}
            className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#18181B] hover:bg-[#C67D00] text-white keep-white text-xs font-bold uppercase tracking-[0.15em] transition shadow-md"
          >
            <Package className="w-4 h-4 text-[#FCA600]" />
            Track Your Order
            <ArrowRight className="w-4 h-4" />
          </Link>

          <Link
            href={shopHomePath}
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-white border border-[#D8CBB4] hover:border-[#C67D00] text-[#18181B] text-xs font-bold uppercase tracking-[0.14em] transition"
          >
            <ShoppingBag className="w-4 h-4 text-[#C67D00]" />
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
