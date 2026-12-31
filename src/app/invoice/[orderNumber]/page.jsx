"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { formatPrice } from "@/app/utils/storeConfig";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Loader2,
  Lock,
  MapPin,
  Package,
  ShieldCheck,
} from "lucide-react";
import toast from "react-hot-toast";

export default function CustomInvoicePayPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[80vh] bg-[#FAF7F2] flex items-center justify-center text-sm text-[#6B5E4C]">
          Loading your custom invoice...
        </div>
      }
    >
      <InvoiceContent />
    </Suspense>
  );
}

function InvoiceContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const orderNumber = params?.orderNumber || "";
  const token = searchParams.get("token") || "";
  const isCancelled = searchParams.get("cancelled") === "1";

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [order, setOrder] = useState(null);
  const [paying, setPaying] = useState(false);

  const [shipping, setShipping] = useState({
    fullName: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    postalCode: "",
    country: "United States",
  });

  useEffect(() => {
    let active = true;

    async function fetchInvoice() {
      if (!orderNumber || !token) {
        setErrorMsg("Missing invoice verification token.");
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(
          `/api/invoice/${encodeURIComponent(orderNumber)}?token=${encodeURIComponent(
            token
          )}`
        );
        const data = await res.json();
        if (!active) return;

        if (!res.ok || !data?.order) {
          setErrorMsg(data?.error || "Invoice not found.");
          return;
        }

        setOrder(data.order);
        setShipping({
          fullName: data.order.customer_name || "",
          phone: data.order.customer_phone || "",
          address: data.order.shipping_address || "",
          city: data.order.shipping_city || "",
          state: data.order.shipping_state || "",
          postalCode: data.order.shipping_postal_code || "",
          country: data.order.shipping_country || "United States",
        });
      } catch (err) {
        if (active) setErrorMsg(err?.message || "Failed to load invoice.");
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchInvoice();
    return () => {
      active = false;
    };
  }, [orderNumber, token]);

  const handlePayInvoice = async (e) => {
    e.preventDefault();
    if (!order || order.payment_status === "paid") return;

    if (
      !shipping.fullName.trim() ||
      !shipping.phone.trim() ||
      !shipping.address.trim() ||
      !shipping.city.trim() ||
      !shipping.country.trim()
    ) {
      toast.error("Please fill in your name, phone, and shipping address.");
      return;
    }

    setPaying(true);
    const toastId = toast.loading("Preparing secure Stripe Checkout...");
    try {
      const res = await fetch("/api/invoice/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNumber: order.order_number,
          token,
          shipping,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.url) {
        throw new Error(data?.error || "Could not start Stripe payment.");
      }

      toast.loading("Redirecting to Stripe...", { id: toastId });
      window.location.assign(data.url);
    } catch (err) {
      toast.error(err.message || "Payment error", { id: toastId });
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[80vh] bg-[#FAF7F2] flex flex-col items-center justify-center text-[#18181B]">
        <Loader2 className="w-9 h-9 text-[#C67D00] animate-spin mb-3" />
        <p className="text-sm text-[#6B5E4C]">Loading invoice details...</p>
      </div>
    );
  }

  if (errorMsg || !order) {
    return (
      <div className="min-h-[80vh] bg-[#FAF7F2] text-[#18181B] px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-white border border-red-200 rounded-2xl p-8 text-center shadow-sm space-y-4">
          <AlertCircle className="w-10 h-10 text-red-600 mx-auto" />
          <h1 className="font-editorial text-2xl font-bold">
            Invoice Unavailable
          </h1>
          <p className="text-sm text-[#6B5E4C]">
            {errorMsg || "This invoice link is invalid or expired."}
          </p>
          <Link
            href="/account"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#18181B] text-white keep-white text-xs font-bold uppercase tracking-wider"
          >
            Check My Orders
          </Link>
        </div>
      </div>
    );
  }

  const isPaid = order.payment_status === "paid";
  const attachments = Array.isArray(order.attachments)
    ? order.attachments.filter(Boolean)
    : [];

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#18181B] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {isCancelled && !isPaid && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center gap-3 text-xs sm:text-sm text-amber-900">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
            <span>
              Payment was cancelled. You can review your custom invoice and pay whenever ready.
            </span>
          </div>
        )}

        {/* Top Invoice Banner */}
        <div className="bg-white border border-[#E6D9C2] rounded-3xl p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FAF7F2] border border-[#E6D9C2] text-[11px] font-bold uppercase tracking-[0.18em] text-[#C67D00] mb-2">
              <FileText className="w-3.5 h-3.5" />
              Custom Order Invoice
            </div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-bold">
              Invoice <span className="font-mono text-[#C67D00]">{order.order_number}</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#6B5E4C] mt-1">
              Prepared for <strong className="text-[#18181B]">{order.customer_email}</strong>
            </p>
          </div>

          <div className="text-left sm:text-right space-y-1">
            <span
              className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${
                isPaid
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-amber-50 text-amber-800 border-amber-200"
              }`}
            >
              {isPaid ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" /> Paid & Confirmed
                </>
              ) : (
                "Awaiting Payment"
              )}
            </span>
            <p className="text-2xl sm:text-3xl font-extrabold text-[#18181B]">
              {formatPrice(order.total_amount)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: LINE ITEMS, NOTES, ATTACHMENTS */}
          <div className="lg:col-span-7 space-y-6">
            <section className="bg-white border border-[#E6D9C2] rounded-2xl p-6 shadow-xs space-y-4">
              <h2 className="font-heading text-lg font-bold flex items-center gap-2 pb-3 border-b border-[#EFE6D6]">
                <Package className="w-5 h-5 text-[#C67D00]" />
                Custom Line Items ({order.order_items?.length || 0})
              </h2>

              <div className="space-y-3">
                {(order.order_items || []).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3.5 p-3 rounded-xl bg-[#FAF7F2] border border-[#EFE6D6]"
                  >
                    {item.img_src ? (
                      <img
                        src={item.img_src}
                        alt={item.product_name}
                        className="w-16 h-16 object-contain rounded-lg bg-white border border-[#E8DEC8] p-1 shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-lg bg-white border border-[#E8DEC8] flex items-center justify-center text-[#C67D00] shrink-0">
                        <Package className="w-6 h-6" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-[#18181B]">
                        {item.product_name}
                      </p>
                      <p className="text-xs text-[#6B5E4C] mt-0.5">
                        Spec: {item.selected_size || "Custom"} &bull; Qty:{" "}
                        {item.quantity} &times; {formatPrice(item.unit_price)}
                      </p>
                    </div>
                    <p className="text-sm font-extrabold text-[#18181B] shrink-0">
                      {formatPrice(item.line_total)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-[#EFE6D6] space-y-1.5 text-sm">
                <div className="flex justify-between text-[#6B5E4C]">
                  <span>Subtotal</span>
                  <span className="font-semibold text-[#18181B]">
                    {formatPrice(order.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-[#6B5E4C]">
                  <span>Shipping</span>
                  <span className="font-semibold text-[#18181B]">
                    {Number(order.shipping_fee || 0) > 0
                      ? formatPrice(order.shipping_fee)
                      : "Included"}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#EFE6D6] text-base font-extrabold text-[#18181B]">
                  <span>Total (USD)</span>
                  <span className="text-[#C67D00]">
                    {formatPrice(order.total_amount)}
                  </span>
                </div>
              </div>
            </section>

            {order.order_notes && (
              <section className="bg-white border border-[#E6D9C2] rounded-2xl p-6 shadow-xs space-y-2">
                <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-[#18181B]">
                  Custom Notes &amp; Production Specifications
                </h3>
                <p className="text-sm text-[#494540] whitespace-pre-line leading-relaxed">
                  {order.order_notes}
                </p>
              </section>
            )}

            {attachments.length > 0 && (
              <section className="bg-white border border-[#E6D9C2] rounded-2xl p-6 shadow-xs space-y-3">
                <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-[#18181B] flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-[#C67D00]" />
                  Reference &amp; Mockup Images
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {attachments.map((imgUrl, idx) => (
                    <a
                      key={idx}
                      href={imgUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block aspect-square rounded-xl overflow-hidden border border-[#E8DEC8] bg-[#FAF7F2] hover:border-[#C67D00] transition"
                    >
                      <img
                        src={imgUrl}
                        alt={`Reference ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </a>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* RIGHT: SHIPPING FORM + PAY WITH STRIPE (OR PAID RECEIPT) */}
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            {isPaid ? (
              <div className="bg-white border border-emerald-200 rounded-2xl p-6 sm:p-8 shadow-sm text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h2 className="font-editorial text-2xl font-bold">
                  This Invoice Is Paid
                </h2>
                <p className="text-sm text-[#6B5E4C]">
                  Sign in with your Email OTP anytime to track production and courier updates.
                </p>
                <Link
                  href={`/account?order=${encodeURIComponent(
                    order.order_number
                  )}&email=${encodeURIComponent(order.customer_email)}`}
                  className="inline-flex items-center justify-center gap-2 w-full py-3.5 px-6 rounded-full bg-[#18181B] hover:bg-[#C67D00] text-white keep-white text-xs font-bold uppercase tracking-[0.16em] transition shadow-md"
                >
                  Track Your Order
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ) : (
              <form
                onSubmit={handlePayInvoice}
                className="bg-white border border-[#E6D9C2] rounded-2xl p-6 shadow-sm space-y-4"
              >
                <h2 className="font-heading text-lg font-bold flex items-center gap-2 pb-3 border-b border-[#EFE6D6]">
                  <MapPin className="w-5 h-5 text-[#C67D00]" />
                  Confirm Shipping &amp; Pay
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#494540] mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={shipping.fullName}
                      onChange={(e) =>
                        setShipping({ ...shipping, fullName: e.target.value })
                      }
                      placeholder="Your Full Name"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD0BA] text-sm focus:outline-none focus:border-[#C67D00]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#494540] mb-1">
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
                      className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD0BA] text-sm focus:outline-none focus:border-[#C67D00]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#494540] mb-1">
                    Street Address *
                  </label>
                  <input
                    type="text"
                    required
                    value={shipping.address}
                    onChange={(e) =>
                      setShipping({ ...shipping, address: e.target.value })
                    }
                    placeholder="Street, Apt / Suite"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD0BA] text-sm focus:outline-none focus:border-[#C67D00]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#494540] mb-1">
                      City *
                    </label>
                    <input
                      type="text"
                      required
                      value={shipping.city}
                      onChange={(e) =>
                        setShipping({ ...shipping, city: e.target.value })
                      }
                      placeholder="City"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD0BA] text-sm focus:outline-none focus:border-[#C67D00]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#494540] mb-1">
                      State
                    </label>
                    <input
                      type="text"
                      value={shipping.state}
                      onChange={(e) =>
                        setShipping({ ...shipping, state: e.target.value })
                      }
                      placeholder="State"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD0BA] text-sm focus:outline-none focus:border-[#C67D00]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#494540] mb-1">
                      Postal Code
                    </label>
                    <input
                      type="text"
                      value={shipping.postalCode}
                      onChange={(e) =>
                        setShipping({ ...shipping, postalCode: e.target.value })
                      }
                      placeholder="Postal"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD0BA] text-sm focus:outline-none focus:border-[#C67D00]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#494540] mb-1">
                    Country *
                  </label>
                  <input
                    type="text"
                    required
                    value={shipping.country}
                    onChange={(e) =>
                      setShipping({ ...shipping, country: e.target.value })
                    }
                    placeholder="Country"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD0BA] text-sm focus:outline-none focus:border-[#C67D00]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={paying}
                  className="w-full py-4 px-6 rounded-full bg-[#18181B] hover:bg-[#C67D00] disabled:opacity-50 text-white keep-white text-xs sm:text-sm font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-2 transition shadow-lg cursor-pointer"
                >
                  <Lock className="w-4 h-4 text-[#FCA600]" />
                  <span>
                    {paying
                      ? "Connecting to Stripe..."
                      : `Pay with Stripe — ${formatPrice(order.total_amount)}`}
                  </span>
                </button>

                <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#78716C] pt-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Secured by Stripe &bull; Track order after payment via OTP</span>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
