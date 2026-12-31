"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/app/utils/supabaseClient";
import {
  ORDER_STATUS_COLORS,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STEPS,
  PAYMENT_STATUS_COLORS,
  getCustomerOrders,
  getCustomerProfile,
  updateCustomerProfile,
} from "@/app/utils/shopOrdersAPI";
import { formatPrice } from "@/app/utils/storeConfig";
import { useStoreMode } from "@/context/StoreModeContext";
import {
  CheckCircle2,
  LogOut,
  MapPin,
  Package,
  RefreshCw,
  ShoppingBag,
  Truck,
  User,
} from "lucide-react";
import toast from "react-hot-toast";

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[75vh] bg-[#FAF7F2] flex items-center justify-center text-sm text-[#6B5E4C]">
          Loading your account...
        </div>
      }
    >
      <AccountDashboard />
    </Suspense>
  );
}

function AccountDashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { shopHomePath } = useStoreMode();
  const successOrderNumber = searchParams.get("order");
  const isOrderSuccess = searchParams.get("success") === "1";
  const urlEmail = searchParams.get("email") || "";

  const loginRedirectUrl = (() => {
    const accountTarget = successOrderNumber
      ? `/account?order=${encodeURIComponent(successOrderNumber)}${
          isOrderSuccess ? "&success=1" : ""
        }`
      : "/account";
    const qs = new URLSearchParams({ redirect: accountTarget });
    if (urlEmail) qs.set("email", urlEmail);
    return `/login?${qs.toString()}`;
  })();

  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("orders"); // "orders" | "profile"
  const [expandedOrderId, setExpandedOrderId] = useState(null);

  const [profileForm, setProfileForm] = useState({
    fullName: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    postalCode: "",
    country: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const fetchAccountData = async (currentUser) => {
    setLoading(true);
    try {
      const [prof, userOrders] = await Promise.all([
        getCustomerProfile(currentUser.id).catch(() => null),
        getCustomerOrders(currentUser.id).catch((err) => {
          toast.error(err.message || "Could not load orders");
          return [];
        }),
      ]);

      setProfile(prof);
      setOrders(userOrders || []);

      if (prof) {
        const addr = prof.default_address || {};
        setProfileForm({
          fullName: prof.full_name || "",
          phone: prof.phone || "",
          address: addr.address || "",
          city: addr.city || "",
          state: addr.state || "",
          postalCode: addr.postalCode || "",
          country: addr.country || "",
        });
      }

      if (userOrders?.length) {
        if (successOrderNumber) {
          const matched = userOrders.find(
            (o) => o.order_number === successOrderNumber
          );
          if (matched) setExpandedOrderId(matched.id);
        } else {
          setExpandedOrderId(userOrders[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!active) return;
      if (!session?.user) {
        router.replace(loginRedirectUrl);
        return;
      }

      // Verify user still exists on Supabase server (auto-sign-out if deleted in dashboard)
      const { data: userData, error: userErr } = await supabase.auth.getUser();
      if (!active) return;
      if (userErr || !userData?.user) {
        await supabase.auth.signOut();
        router.replace(loginRedirectUrl);
        return;
      }

      setUser(userData.user);
      await fetchAccountData(userData.user);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "SIGNED_OUT" || !session?.user) {
        router.replace(loginRedirectUrl);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router, loginRedirectUrl]);

  const stats = useMemo(() => {
    const totalOrders = orders.length;
    const activeOrders = orders.filter(
      (o) => o.status !== "delivered" && o.status !== "cancelled"
    ).length;
    const totalSpent = orders.reduce(
      (sum, o) => sum + Number(o.total_amount || 0),
      0
    );
    return { totalOrders, activeOrders, totalSpent };
  }, [orders]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!user?.id) return;
    setSavingProfile(true);
    try {
      await updateCustomerProfile(user.id, {
        full_name: profileForm.fullName,
        phone: profileForm.phone,
        default_address: {
          address: profileForm.address,
          city: profileForm.city,
          state: profileForm.state,
          postalCode: profileForm.postalCode,
          country: profileForm.country,
        },
      });
      toast.success("Account details saved!");
    } catch (err) {
      toast.error(err.message || "Failed to update profile");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    toast.success("Signed out");
    router.replace(shopHomePath);
  };

  if (loading && !user) {
    return (
      <div className="min-h-[80vh] bg-[#FAF7F2] flex items-center justify-center">
        <p className="text-sm text-[#6B5E4C]">Loading your customer dashboard...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#18181B] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Top Account Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#E8DEC8]">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C67D00]">
              Customer Dashboard
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl font-bold mt-1">
              Welcome back,{" "}
              <span className="italic font-semibold text-[#C67D00]">
                {profile?.full_name || user?.email?.split("@")[0] || "Athlete"}
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-[#6B5E4C] mt-1">{user?.email}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={shopHomePath}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#18181B] hover:bg-[#C67D00] text-white keep-white text-xs font-bold uppercase tracking-wider transition"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#FCA600]" />
              Shop Gear
            </Link>
            <button
              type="button"
              onClick={() => user && fetchAccountData(user)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-[#D8CBB4] hover:border-[#C67D00] text-xs font-semibold transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Newly Placed Order Banner */}
        {isOrderSuccess && successOrderNumber && (
          <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h2 className="font-heading text-base font-bold text-emerald-950">
                  Thank you! Order {successOrderNumber} has been received.
                </h2>
                <p className="text-xs sm:text-sm text-emerald-800 mt-0.5">
                  A confirmation has been emailed to {user?.email}. You can track your order and shipment progress right below.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-white border border-[#E6D9C2] shadow-xs">
            <p className="text-xs uppercase tracking-wider font-semibold text-[#78716C]">
              Total Orders
            </p>
            <p className="font-editorial text-3xl font-bold mt-1">
              {stats.totalOrders}
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-white border border-[#E6D9C2] shadow-xs">
            <p className="text-xs uppercase tracking-wider font-semibold text-[#78716C]">
              Active In Progress
            </p>
            <p className="font-editorial text-3xl font-bold text-[#C67D00] mt-1">
              {stats.activeOrders}
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-white border border-[#E6D9C2] shadow-xs">
            <p className="text-xs uppercase tracking-wider font-semibold text-[#78716C]">
              Total Order Value
            </p>
            <p className="font-editorial text-3xl font-bold mt-1">
              {formatPrice(stats.totalSpent) || "$0"}
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2 border-b border-[#E8DEC8] pb-3">
          <button
            type="button"
            onClick={() => setActiveTab("orders")}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
              activeTab === "orders"
                ? "bg-[#18181B] text-white keep-white shadow-sm"
                : "bg-white border border-[#E6D9C2] text-[#5E5241] hover:border-[#C67D00]"
            }`}
          >
            <Package className="w-4 h-4" />
            My Orders ({orders.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("profile")}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
              activeTab === "profile"
                ? "bg-[#18181B] text-white keep-white shadow-sm"
                : "bg-white border border-[#E6D9C2] text-[#5E5241] hover:border-[#C67D00]"
            }`}
          >
            <User className="w-4 h-4" />
            Profile & Shipping Address
          </button>
        </div>

        {/* TAB 1: ORDERS LIST */}
        {activeTab === "orders" && (
          <div className="space-y-4">
            {loading ? (
              <div className="p-12 text-center bg-white rounded-2xl border border-[#E6D9C2] text-sm text-[#6B5E4C]">
                Loading orders...
              </div>
            ) : orders.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-2xl border border-[#E6D9C2]">
                <Package className="w-10 h-10 text-[#C67D00] mx-auto mb-3" />
                <h3 className="font-editorial text-2xl font-bold">
                  No orders yet
                </h3>
                <p className="text-sm text-[#6B5E4C] mt-1 mb-5">
                  Browse our ready-to-buy combat gear catalog to place your first order.
                </p>
                <Link
                  href={shopHomePath}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#18181B] text-white keep-white text-xs font-bold uppercase tracking-wider"
                >
                  Browse Shop
                </Link>
              </div>
            ) : (
              orders.map((order) => {
                const isExpanded = expandedOrderId === order.id;
                const currentStepIdx = ORDER_STATUS_STEPS.indexOf(order.status);

                return (
                  <div
                    key={order.id}
                    className="rounded-2xl bg-white border border-[#E6D9C2] overflow-hidden shadow-xs"
                  >
                    {/* Order Summary Header */}
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedOrderId(isExpanded ? null : order.id)
                      }
                      className="w-full p-5 text-left flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#FAF7F2]/60 transition cursor-pointer"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono text-sm font-bold text-[#18181B]">
                            {order.order_number}
                          </span>
                          <span
                            className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                              ORDER_STATUS_COLORS[order.status] ||
                              ORDER_STATUS_COLORS.pending
                            }`}
                          >
                            {ORDER_STATUS_LABELS[order.status] || order.status}
                          </span>
                          <span
                            className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                              PAYMENT_STATUS_COLORS[order.payment_status] ||
                              PAYMENT_STATUS_COLORS.pending
                            }`}
                          >
                            Payment: {order.payment_status}
                          </span>
                          {order.order_type === "custom_invoice" && (
                            <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border bg-purple-50 text-purple-700 border-purple-200">
                              Custom Invoice
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#6B5E4C]">
                          Placed on{" "}
                          {new Date(order.created_at).toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}{" "}
                          • {order.order_items?.length || 0} item(s)
                        </p>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-xs text-[#78716C]">Total</p>
                          <p className="text-lg font-extrabold text-[#18181B]">
                            {formatPrice(order.total_amount)}
                          </p>
                        </div>
                        <span className="text-xs font-bold text-[#C67D00]">
                          {isExpanded ? "Hide Details" : "View Details"}
                        </span>
                      </div>
                    </button>

                    {/* Expanded Details */}
                    {isExpanded && (
                      <div className="border-t border-[#EFE6D6] p-5 bg-[#FAF7F2]/50 space-y-5">
                        {/* Order Progress Pipeline */}
                        {order.status !== "cancelled" && (
                          <div className="grid grid-cols-5 gap-2">
                            {ORDER_STATUS_STEPS.map((st, idx) => {
                              const done = currentStepIdx >= idx;
                              return (
                                <div key={st} className="space-y-1.5">
                                  <div
                                    className={`h-1.5 rounded-full ${
                                      done ? "bg-[#C67D00]" : "bg-[#E2D6C1]"
                                    }`}
                                  />
                                  <p
                                    className={`text-[10px] font-bold uppercase tracking-wider truncate ${
                                      done ? "text-[#18181B]" : "text-[#9A8D78]"
                                    }`}
                                  >
                                    {ORDER_STATUS_LABELS[st]}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {order.tracking_number && (
                          <div className="p-3.5 rounded-xl bg-white border border-[#E6D9C2] flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5 text-xs">
                              <Truck className="w-4 h-4 text-[#C67D00]" />
                              <span className="font-semibold text-[#5E5241]">
                                Tracking Number:
                              </span>
                              <span className="font-mono font-bold text-[#18181B]">
                                {order.tracking_number}
                              </span>
                            </div>
                          </div>
                        )}

                        {order.order_type === "custom_invoice" &&
                          order.payment_status !== "paid" &&
                          order.invoice_token && (
                            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <p className="text-xs font-semibold text-amber-900">
                                This custom invoice is awaiting Stripe payment.
                              </p>
                              <Link
                                href={`/invoice/${encodeURIComponent(
                                  order.order_number
                                )}?token=${encodeURIComponent(order.invoice_token)}`}
                                className="px-4 py-2 rounded-full bg-[#18181B] hover:bg-[#C67D00] text-white keep-white text-xs font-bold uppercase tracking-wider text-center"
                              >
                                Review &amp; Pay Invoice
                              </Link>
                            </div>
                          )}

                        {/* Line Items */}
                        <div className="space-y-2.5">
                          {(order.order_items || []).map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center gap-3 p-3 rounded-xl bg-white border border-[#EFE6D6]"
                            >
                              <img
                                src={item.img_src || "/images/placeholder.png"}
                                alt={item.product_name}
                                className="w-14 h-14 object-contain rounded-lg border border-[#E8DEC8] p-1 bg-white shrink-0"
                              />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-bold text-[#18181B] truncate">
                                  {item.product_name}
                                </p>
                                <p className="text-xs text-[#6B5E4C]">
                                  Size: {item.selected_size} • Qty: {item.quantity} ×{" "}
                                  {formatPrice(item.unit_price)}
                                </p>
                              </div>
                              <p className="text-sm font-bold text-[#18181B]">
                                {formatPrice(item.line_total)}
                              </p>
                            </div>
                          ))}
                        </div>

                        {/* Shipping Summary */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-white p-4 rounded-xl border border-[#EFE6D6]">
                          <div>
                            <p className="font-bold uppercase tracking-wider text-[#78716C] mb-1">
                              Shipping Destination
                            </p>
                            <p className="font-semibold text-[#18181B]">
                              {order.customer_name}
                            </p>
                            <p className="text-[#5E5241]">{order.shipping_address}</p>
                            <p className="text-[#5E5241]">
                              {order.shipping_city}
                              {order.shipping_state ? `, ${order.shipping_state}` : ""}{" "}
                              {order.shipping_postal_code}
                            </p>
                            <p className="text-[#5E5241]">{order.shipping_country}</p>
                            <p className="text-[#5E5241] mt-1">{order.customer_phone}</p>
                          </div>
                          <div>
                            <p className="font-bold uppercase tracking-wider text-[#78716C] mb-1">
                              Payment & Notes
                            </p>
                            <p className="text-[#5E5241]">
                              Method:{" "}
                              <span className="font-semibold text-[#18181B]">
                                {order.payment_method}
                              </span>
                            </p>
                            {order.order_notes && (
                              <p className="text-[#5E5241] mt-1">
                                Notes: {order.order_notes}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: PROFILE & SAVED ADDRESS */}
        {activeTab === "profile" && (
          <form
            onSubmit={handleSaveProfile}
            className="max-w-2xl bg-white border border-[#E6D9C2] rounded-2xl p-6 sm:p-8 shadow-xs space-y-5"
          >
            <h2 className="font-heading text-lg font-bold flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#C67D00]" />
              Saved Profile & Default Shipping Address
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#494540] mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={profileForm.fullName}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, fullName: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD0BA] text-sm focus:outline-none focus:border-[#C67D00]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#494540] mb-1">
                  Phone / WhatsApp
                </label>
                <input
                  type="tel"
                  value={profileForm.phone}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, phone: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD0BA] text-sm focus:outline-none focus:border-[#C67D00]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#494540] mb-1">
                Street Address
              </label>
              <input
                type="text"
                value={profileForm.address}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, address: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD0BA] text-sm focus:outline-none focus:border-[#C67D00]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#494540] mb-1">
                  City
                </label>
                <input
                  type="text"
                  value={profileForm.city}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, city: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD0BA] text-sm focus:outline-none focus:border-[#C67D00]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#494540] mb-1">
                  State
                </label>
                <input
                  type="text"
                  value={profileForm.state}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, state: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD0BA] text-sm focus:outline-none focus:border-[#C67D00]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#494540] mb-1">
                  Postal Code
                </label>
                <input
                  type="text"
                  value={profileForm.postalCode}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, postalCode: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD0BA] text-sm focus:outline-none focus:border-[#C67D00]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#494540] mb-1">
                Country
              </label>
              <input
                type="text"
                value={profileForm.country}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, country: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD0BA] text-sm focus:outline-none focus:border-[#C67D00]"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="px-7 py-3 rounded-full bg-[#18181B] hover:bg-[#C67D00] text-white keep-white text-xs font-bold uppercase tracking-[0.15em] transition cursor-pointer"
            >
              {savingProfile ? "Saving..." : "Save Account Details"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
