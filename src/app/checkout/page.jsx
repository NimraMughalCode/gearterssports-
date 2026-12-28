"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import {
  hydrateCart,
  selectCartItems,
  selectCartSubtotal,
} from "@/ReduxToolkit/CartSlice";
import { formatPrice } from "@/app/utils/storeConfig";
import { supabase } from "@/app/utils/supabaseClient";
import {
  createCustomerOrder,
  generateOrderNumber,
  getCustomerProfile,
} from "@/app/utils/shopOrdersAPI";
import EmailOtpAuthCard from "@/components/EmailOtpAuthCard";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  Package,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from "lucide-react";
import toast from "react-hot-toast";

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[80vh] bg-[#FAF7F2] flex items-center justify-center text-sm text-[#6B5E4C]">
          Loading secure checkout...
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}

function CheckoutContent() {
  const searchParams = useSearchParams();
  const isCancelled = searchParams.get("cancelled") === "1";

  const dispatch = useDispatch();
  const items = useSelector(selectCartItems);
  const subtotal = useSelector(selectCartSubtotal);

  const [sessionUser, setSessionUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  const [shipping, setShipping] = useState({
    fullName: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    postalCode: "",
    country: "United States",
    notes: "",
  });

  const [placingOrder, setPlacingOrder] = useState(false);

  useEffect(() => {
    dispatch(hydrateCart());
  }, [dispatch]);

  // Separate effect avoids Supabase auth-lock deadlocks inside onAuthStateChange
  useEffect(() => {
    if (!sessionUser?.id) return;
    let active = true;
    getCustomerProfile(sessionUser.id)
      .then((profile) => {
        if (!active || !profile) return;
        const addr = profile.default_address || {};
        setShipping((prev) => ({
          ...prev,
          fullName: prev.fullName || profile.full_name || "",
          phone: prev.phone || profile.phone || "",
          address: prev.address || addr.address || "",
          city: prev.city || addr.city || "",
          state: prev.state || addr.state || "",
          postalCode: prev.postalCode || addr.postalCode || "",
          country: prev.country || addr.country || "United States",
        }));
      })
      .catch((e) => {
        console.warn("Could not preload profile:", e?.message);
      });
    return () => {
      active = false;
    };
  }, [sessionUser?.id]);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!active) return;
      if (session?.user) {
        const { data: userData, error: userErr } = await supabase.auth.getUser();
        if (userErr || !userData?.user) {
          await supabase.auth.signOut();
          if (active) {
            setSessionUser(null);
            setAuthReady(true);
          }
          return;
        }
        if (active) setSessionUser(userData.user);
      }
      if (active) setAuthReady(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setSessionUser(session?.user || null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const shippingFee = 0;
  const grandTotal = Number(subtotal || 0) + shippingFee;

  const handleStripeCheckout = async (e) => {
    e.preventDefault();

    if (!sessionUser?.id) {
      toast.error("Please verify your email via OTP first.");
      return;
    }
    if (!items.length) {
      toast.error("Your bag is empty.");
      return;
    }
    if (
      !shipping.fullName.trim() ||
      !shipping.phone.trim() ||
      !shipping.address.trim() ||
      !shipping.city.trim() ||
      !shipping.country.trim()
    ) {
      toast.error("Please fill in all required shipping details.");
      return;
    }

    setPlacingOrder(true);
    const toastId = toast.loading("Connecting securely to Stripe Checkout...");
    const controller = new AbortController();
    const fetchTimer = setTimeout(() => controller.abort(), 20000);

    try {
      const orderNumber = generateOrderNumber();

      // 1. Create authoritative Stripe Checkout Session
      const sessionRes = await fetch("/api/stripe/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          items,
          orderNumber,
          customerEmail: sessionUser.email,
          userId: sessionUser.id,
        }),
      });
      clearTimeout(fetchTimer);

      const sessionData = await sessionRes.json();
      if (!sessionRes.ok || !sessionData?.url) {
        throw new Error(sessionData?.error || "Could not start Stripe payment.");
      }

      // 2. Save pending order linked to this Stripe session
      toast.loading("Saving your order details...", { id: toastId });
      await Promise.race([
        createCustomerOrder({
          userId: sessionUser.id,
          customerEmail: sessionUser.email,
          shipping,
          items,
          paymentMethod: "stripe",
          stripeSessionId: sessionData.sessionId,
          orderNumber,
          subtotal,
          shippingFee,
        }),
        new Promise((_, reject) =>
          setTimeout(
            () => reject(new Error("Saving order timed out. Please refresh and try again.")),
            15000
          )
        ),
      ]);

      toast.loading("Redirecting to Stripe...", { id: toastId });
      window.location.assign(sessionData.url);
    } catch (err) {
      clearTimeout(fetchTimer);
      const message =
        err?.name === "AbortError"
          ? "Stripe connection timed out. Please refresh and try again."
          : err?.message || "Checkout failed";
      toast.error(message, { id: toastId });
      setPlacingOrder(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="min-h-[80vh] bg-[#FAF7F2] text-[#18181B] px-4 py-16 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 rounded-2xl bg-white border border-[#E6D9C2] flex items-center justify-center text-[#C67D00] mb-4 shadow-xs">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h1 className="font-editorial text-3xl sm:text-4xl font-bold">
          Your bag is currently empty
        </h1>
        <p className="text-sm text-[#6B5E4C] max-w-md mt-2">
          Add ready-to-buy boxing gear to your bag before checking out.
        </p>
        <div className="mt-6 flex flex-wrap gap-3 justify-center">
          <Link
            href="/shop"
            className="px-7 py-3 rounded-full bg-[#18181B] hover:bg-[#C67D00] text-white keep-white text-xs font-bold uppercase tracking-[0.16em] transition"
          >
            Explore Shop
          </Link>
          <Link
            href="/account"
            className="px-6 py-3 rounded-full bg-white border border-[#D8CBB4] hover:border-[#C67D00] text-[#18181B] text-xs font-bold uppercase tracking-[0.14em] transition"
          >
            My Orders
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#18181B] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Top Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#E8DEC8] mb-8">
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5E5241] hover:text-[#C67D00] transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Continue Shopping
          </Link>

          <div className="flex items-center gap-2 text-xs font-semibold text-[#5E5241]">
            <Lock className="w-3.5 h-3.5 text-emerald-600" />
            <span>Stripe Encrypted Checkout • Instant Account Verification</span>
          </div>
        </div>

        {isCancelled && (
          <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center gap-3 text-xs sm:text-sm text-amber-900">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
            <span>
              Your Stripe payment was cancelled. No charge was made and your bag items are saved below.
            </span>
          </div>
        )}

        <h1 className="font-editorial text-3xl sm:text-4xl font-bold mb-8">
          Secure <span className="italic font-semibold text-[#C67D00]">Checkout</span>
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT COLUMN: OTP + SHIPPING + STRIPE PAY */}
          <div className="lg:col-span-7 space-y-6">
            {/* STEP 1: EMAIL OTP VERIFICATION & ACCOUNT */}
            <section className="rounded-2xl border border-[#E6D9C2] bg-white p-5 sm:p-6 shadow-xs">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center ${
                      sessionUser
                        ? "bg-emerald-600 text-white keep-white"
                        : "bg-[#18181B] text-white keep-white"
                    }`}
                  >
                    {sessionUser ? "✓" : "1"}
                  </span>
                  <h2 className="font-heading text-base sm:text-lg font-bold">
                    Email Verification & Customer Account
                  </h2>
                </div>
                {sessionUser && (
                  <button
                    type="button"
                    onClick={async () => {
                      await supabase.auth.signOut();
                      setSessionUser(null);
                    }}
                    className="text-xs font-semibold text-[#C67D00] hover:underline cursor-pointer"
                  >
                    Switch Email
                  </button>
                )}
              </div>

              {!authReady ? (
                <p className="text-xs text-[#6B5E4C]">Checking account status...</p>
              ) : sessionUser ? (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                      Account Verified
                    </p>
                    <p className="text-sm font-semibold text-[#18181B] truncate">
                      {sessionUser.email}
                    </p>
                  </div>
                </div>
              ) : (
                <EmailOtpAuthCard
                  compact
                  redirectPath="/checkout"
                  title="Verify Email to Continue"
                  subtitle="We'll email a 6-digit code and automatically set up your Gearters account so you can track this order."
                  onVerified={(sess) => {
                    if (sess?.user) setSessionUser(sess.user);
                  }}
                />
              )}
            </section>

            {/* STEP 2 & 3: SHIPPING & STRIPE PAYMENT */}
            <form
              onSubmit={handleStripeCheckout}
              className={`space-y-6 transition-opacity duration-300 ${
                sessionUser ? "opacity-100" : "opacity-55 pointer-events-none select-none"
              }`}
            >
              {/* STEP 2: SHIPPING DETAILS */}
              <section className="rounded-2xl border border-[#E6D9C2] bg-white p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-full bg-[#18181B] text-white keep-white text-xs font-bold flex items-center justify-center">
                    2
                  </span>
                  <h2 className="font-heading text-base sm:text-lg font-bold flex items-center gap-2">
                    <span>Shipping Details</span>
                    <MapPin className="w-4 h-4 text-[#C67D00]" />
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#494540] mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={shipping.fullName}
                      onChange={(e) =>
                        setShipping({ ...shipping, fullName: e.target.value })
                      }
                      placeholder="John Carter"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD0BA] text-sm focus:outline-none focus:border-[#C67D00]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#494540] mb-1">
                      Phone / WhatsApp *
                    </label>
                    <input
                      type="tel"
                      required
                      value={shipping.phone}
                      onChange={(e) =>
                        setShipping({ ...shipping, phone: e.target.value })
                      }
                      placeholder="+1 555 019 2834"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD0BA] text-sm focus:outline-none focus:border-[#C67D00]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#494540] mb-1">
                    Street Address *
                  </label>
                  <input
                    type="text"
                    required
                    value={shipping.address}
                    onChange={(e) =>
                      setShipping({ ...shipping, address: e.target.value })
                    }
                    placeholder="House / Apt, Street, Area"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD0BA] text-sm focus:outline-none focus:border-[#C67D00]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#494540] mb-1">
                      City *
                    </label>
                    <input
                      type="text"
                      required
                      value={shipping.city}
                      onChange={(e) =>
                        setShipping({ ...shipping, city: e.target.value })
                      }
                      placeholder="New York"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD0BA] text-sm focus:outline-none focus:border-[#C67D00]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#494540] mb-1">
                      State / Region
                    </label>
                    <input
                      type="text"
                      value={shipping.state}
                      onChange={(e) =>
                        setShipping({ ...shipping, state: e.target.value })
                      }
                      placeholder="NY"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD0BA] text-sm focus:outline-none focus:border-[#C67D00]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#494540] mb-1">
                      Postal Code
                    </label>
                    <input
                      type="text"
                      value={shipping.postalCode}
                      onChange={(e) =>
                        setShipping({ ...shipping, postalCode: e.target.value })
                      }
                      placeholder="10001"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD0BA] text-sm focus:outline-none focus:border-[#C67D00]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#494540] mb-1">
                    Country *
                  </label>
                  <input
                    type="text"
                    required
                    value={shipping.country}
                    onChange={(e) =>
                      setShipping({ ...shipping, country: e.target.value })
                    }
                    placeholder="United States"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD0BA] text-sm focus:outline-none focus:border-[#C67D00]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#494540] mb-1">
                    Order Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={shipping.notes}
                    onChange={(e) =>
                      setShipping({ ...shipping, notes: e.target.value })
                    }
                    placeholder="Any delivery or sizing instructions..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD0BA] text-sm focus:outline-none focus:border-[#C67D00]"
                  />
                </div>
              </section>

              {/* STEP 3: STRIPE PAYMENT */}
              <section className="rounded-2xl border border-[#E6D9C2] bg-white p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-full bg-[#18181B] text-white keep-white text-xs font-bold flex items-center justify-center">
                    3
                  </span>
                  <h2 className="font-heading text-base sm:text-lg font-bold flex items-center gap-2">
                    <span>Stripe Online Payment</span>
                    <CreditCard className="w-4 h-4 text-[#C67D00]" />
                  </h2>
                </div>

                <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#C67D00]/40 flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-[#18181B] text-[#FCA600] flex items-center justify-center shrink-0">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#18181B]">
                      Credit / Debit Card, Apple Pay & Google Pay
                    </p>
                    <p className="text-xs text-[#6B5E4C] mt-0.5 leading-relaxed">
                      You will be redirected to Stripe&apos;s encrypted checkout page to complete payment securely. Your order confirms automatically upon payment.
                    </p>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!sessionUser || placingOrder}
                  className="w-full py-4 px-6 rounded-full bg-[#18181B] hover:bg-[#C67D00] disabled:opacity-50 text-white keep-white text-xs sm:text-sm font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-2 transition shadow-lg cursor-pointer mt-2"
                >
                  <Lock className="w-4 h-4 text-[#FCA600]" />
                  <span>
                    {placingOrder
                      ? "Redirecting to Stripe..."
                      : `Pay with Stripe — ${formatPrice(grandTotal)}`}
                  </span>
                </button>
              </section>
            </form>
          </div>

          {/* RIGHT COLUMN: ORDER SUMMARY */}
          <aside className="lg:col-span-5 lg:sticky lg:top-28 rounded-2xl border border-[#E6D9C2] bg-white p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-[#EFE6D6]">
              <h2 className="font-heading text-lg font-bold flex items-center gap-2">
                <Package className="w-5 h-5 text-[#C67D00]" />
                Order Summary
              </h2>
              <span className="text-xs font-semibold text-[#6B5E4C]">
                {items.reduce((s, it) => s + (it.quantity || 0), 0)} items
              </span>
            </div>

            <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
              {items.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-[#FAF7F2] border border-[#EFE6D6]"
                >
                  <img
                    src={item.img_src || "/images/placeholder.png"}
                    alt={item.name}
                    className="w-14 h-14 object-contain rounded-lg bg-white border border-[#E8DEC8] p-1 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-[#18181B] truncate">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-[#6B5E4C]">
                      Size: {item.size} • Qty: {item.quantity}
                    </p>
                  </div>
                  <p className="text-xs font-bold text-[#18181B] shrink-0">
                    {formatPrice(item.price * item.quantity)}
                  </p>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-[#EFE6D6] space-y-2 text-sm">
              <div className="flex justify-between text-[#6B5E4C]">
                <span>Subtotal</span>
                <span className="font-semibold text-[#18181B]">
                  {formatPrice(subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#6B5E4C]">
                <span>Shipping</span>
                <span className="text-xs font-semibold text-emerald-700">
                  Included / Express
                </span>
              </div>
              <div className="flex justify-between pt-3 border-t border-[#EFE6D6] text-base font-extrabold text-[#18181B]">
                <span>Total (USD)</span>
                <span>{formatPrice(grandTotal)}</span>
              </div>
            </div>

            <div className="space-y-2 pt-2 text-xs text-[#6B5E4C]">
              <p className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                Order saved automatically to your Gearters dashboard
              </p>
              <p className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#C67D00] shrink-0" />
                Live order & tracking updates via email and dashboard
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
