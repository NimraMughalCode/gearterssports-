"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "@iconify/react";
import toast from "react-hot-toast";
import { supabase } from "@/app/utils/supabaseClient";
import {
  ORDER_STATUS_COLORS,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_COLORS,
  getAllOrdersAdmin,
  updateOrderAdmin,
} from "@/app/utils/shopOrdersAPI";
import { formatPrice } from "@/app/utils/storeConfig";
import { Copy, FileText, Mail, Plus } from "lucide-react";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all"); // all | storefront | custom_invoice
  const [search, setSearch] = useState("");
  const [drafts, setDrafts] = useState({}); // { [orderId]: { status, payment_status, tracking_number } }
  const [savingId, setSavingId] = useState(null);
  const [resendingId, setResendingId] = useState(null);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const data = await getAllOrdersAdmin();
      setOrders(data);
      const nextDrafts = {};
      for (const o of data) {
        nextDrafts[o.id] = {
          status: o.status || "pending",
          payment_status: o.payment_status || "pending",
          tracking_number: o.tracking_number || "",
        };
      }
      setDrafts(nextDrafts);
    } catch (err) {
      toast.error(err.message || "Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (typeFilter !== "all" && (o.order_type || "storefront") !== typeFilter) {
        return false;
      }
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase().trim();
        return (
          o.order_number?.toLowerCase().includes(q) ||
          o.customer_email?.toLowerCase().includes(q) ||
          o.customer_name?.toLowerCase().includes(q) ||
          o.tracking_number?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orders, statusFilter, typeFilter, search]);

  const getOrderPayUrl = (order) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    return `${origin}/invoice/${encodeURIComponent(
      order.order_number
    )}?token=${encodeURIComponent(order.invoice_token || "")}`;
  };

  const handleCopyPayLink = async (order) => {
    if (!order.invoice_token) return toast.error("No invoice token on this order.");
    await navigator.clipboard.writeText(getOrderPayUrl(order));
    toast.success(`Payment link copied for ${order.order_number}`);
  };

  const handleResendInvoiceEmail = async (order) => {
    setResendingId(order.id);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Admin session required.");

      const res = await fetch("/api/admin/invoices", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ orderId: order.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Could not resend invoice.");
      toast.success(`Invoice emailed to ${order.customer_email}`);
    } catch (err) {
      toast.error(err.message || "Failed to resend email");
    } finally {
      setResendingId(null);
    }
  };

  const handleSaveOrder = async (orderId) => {
    const draft = drafts[orderId];
    if (!draft) return;
    setSavingId(orderId);
    try {
      await updateOrderAdmin(orderId, draft);
      toast.success("Order updated!");
      await loadOrders();
    } catch (err) {
      toast.error(err.message || "Failed to update order");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 pb-4 border-b border-gray-800">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Icon icon="solar:bag-check-bold" className="text-yellow-400" />{" "}
            Customer Orders
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Review customer orders, update fulfillment status, confirm payment, and add courier tracking numbers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admin/orders/create"
            className="px-4 py-2 rounded-lg bg-yellow-500 hover:bg-yellow-400 text-black text-xs font-bold flex items-center gap-1.5 shadow"
          >
            <Plus className="w-4 h-4" />
            Create Custom Invoice
          </Link>
          <button
            type="button"
            onClick={loadOrders}
            className="px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-semibold text-yellow-400 border border-yellow-500/30 w-fit cursor-pointer"
          >
            Refresh ({orders.length})
          </button>
        </div>
      </div>

      {/* Type + Status Filters */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "all", label: "All Orders" },
            { id: "storefront", label: "Storefront Orders" },
            { id: "custom_invoice", label: "Custom Invoices" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTypeFilter(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                typeFilter === t.id
                  ? "bg-white text-black"
                  : "bg-gray-900 border border-gray-700 text-gray-300 hover:border-yellow-500/40"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col md:flex-row gap-3 justify-between">
        <div className="flex flex-wrap gap-2">
          {["all", "pending", "confirmed", "processing", "shipped", "delivered", "cancelled"].map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer transition ${
                  statusFilter === st
                    ? "bg-yellow-500 text-black"
                    : "bg-gray-800 hover:bg-gray-700 text-gray-300"
                }`}
              >
                {st}
              </button>
            )
          )}
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search order #, email, customer..."
          className="px-3.5 py-2 rounded-lg bg-gray-900 border border-yellow-500/40 text-sm text-white placeholder:text-gray-500 outline-none focus:border-yellow-400 md:w-72"
        />
        </div>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400">
          Loading customer orders...
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="text-center py-16 bg-gray-900/60 border border-gray-800 rounded-xl text-gray-400">
          No orders match your filter yet.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const draft = drafts[order.id] || {
              status: order.status,
              payment_status: order.payment_status,
              tracking_number: order.tracking_number || "",
            };

            return (
              <div
                key={order.id}
                className="bg-gray-900 border border-yellow-500/35 rounded-xl p-5 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-base font-bold text-yellow-400">
                        {order.order_number}
                      </span>
                      {order.order_type === "custom_invoice" && (
                        <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full border bg-purple-500/15 text-purple-300 border-purple-500/30 flex items-center gap-1">
                          <FileText className="w-3 h-3" />
                          Custom Invoice
                        </span>
                      )}
                      <span
                        className={`text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                          ORDER_STATUS_COLORS[order.status] || ""
                        }`}
                      >
                        {ORDER_STATUS_LABELS[order.status] || order.status}
                      </span>
                      <span
                        className={`text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                          PAYMENT_STATUS_COLORS[order.payment_status] || ""
                        }`}
                      >
                        Payment: {order.payment_status}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 mt-1">
                      {order.customer_name} • {order.customer_email} • {order.customer_phone}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Ship to: {order.shipping_address}, {order.shipping_city},{" "}
                      {order.shipping_country} ({order.shipping_postal_code})
                    </p>
                  </div>

                  <div className="text-left lg:text-right">
                    <p className="text-xl font-extrabold text-white">
                      {formatPrice(order.total_amount)}
                    </p>
                    <p className="text-xs text-gray-400">
                      Method: {order.payment_method} •{" "}
                      {new Date(order.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>

                {/* Items */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2 border-t border-gray-800">
                  {(order.order_items || []).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-2.5 p-2 rounded-lg bg-gray-800/70 border border-gray-700"
                    >
                      <img
                        src={item.img_src || "/images/placeholder.png"}
                        alt={item.product_name}
                        className="w-11 h-11 object-contain rounded bg-white p-0.5 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">
                          {item.product_name}
                        </p>
                        <p className="text-[11px] text-gray-400">
                          {item.selected_size} × {item.quantity} •{" "}
                          {formatPrice(item.line_total)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {order.order_notes && (
                  <p className="text-xs text-yellow-300 bg-yellow-500/10 border border-yellow-500/25 px-3 py-2 rounded-lg">
                    Customer Note: {order.order_notes}
                  </p>
                )}

                {order.order_type === "custom_invoice" && order.invoice_token && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-800">
                    <div className="flex flex-wrap items-center gap-2">
                      {(order.attachments || []).map((url, idx) => (
                        <a
                          key={idx}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-yellow-400 hover:underline bg-gray-800 px-2.5 py-1 rounded border border-gray-700"
                        >
                          Mockup #{idx + 1}
                        </a>
                      ))}
                    </div>

                    {order.payment_status !== "paid" && (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopyPayLink(order)}
                          className="px-3 py-1.5 rounded bg-gray-800 hover:bg-gray-700 border border-yellow-500/40 text-xs font-semibold text-yellow-300 flex items-center gap-1.5 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          Copy Pay Link
                        </button>
                        <button
                          type="button"
                          disabled={resendingId === order.id}
                          onClick={() => handleResendInvoiceEmail(order)}
                          className="px-3 py-1.5 rounded bg-gray-800 hover:bg-gray-700 border border-gray-700 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                        >
                          <Mail className="w-3.5 h-3.5 text-yellow-400" />
                          {resendingId === order.id ? "Sending..." : "Resend Invoice Email"}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Fulfillment Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-3 border-t border-gray-800 items-end">
                  <div>
                    <label className="block text-[11px] uppercase text-gray-400 font-semibold mb-1">
                      Order Status
                    </label>
                    <select
                      value={draft.status}
                      onChange={(e) =>
                        setDrafts({
                          ...drafts,
                          [order.id]: { ...draft, status: e.target.value },
                        })
                      }
                      className="w-full p-2 rounded bg-gray-800 border border-gray-700 text-xs text-white"
                    >
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="processing">Processing</option>
                      <option value="shipped">Shipped</option>
                      <option value="delivered">Delivered</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] uppercase text-gray-400 font-semibold mb-1">
                      Payment Status
                    </label>
                    <select
                      value={draft.payment_status}
                      onChange={(e) =>
                        setDrafts({
                          ...drafts,
                          [order.id]: {
                            ...draft,
                            payment_status: e.target.value,
                          },
                        })
                      }
                      className="w-full p-2 rounded bg-gray-800 border border-gray-700 text-xs text-white"
                    >
                      <option value="pending">Pending</option>
                      <option value="paid">Paid</option>
                      <option value="failed">Failed</option>
                      <option value="refunded">Refunded</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] uppercase text-gray-400 font-semibold mb-1">
                      Tracking Number
                    </label>
                    <input
                      type="text"
                      value={draft.tracking_number}
                      onChange={(e) =>
                        setDrafts({
                          ...drafts,
                          [order.id]: {
                            ...draft,
                            tracking_number: e.target.value,
                          },
                        })
                      }
                      placeholder="DHL / FedEx tracking..."
                      className="w-full p-2 rounded bg-gray-800 border border-gray-700 text-xs text-white"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={savingId === order.id}
                    onClick={() => handleSaveOrder(order.id)}
                    className="py-2 px-4 rounded-lg bg-yellow-500 hover:bg-yellow-400 text-black text-xs font-bold transition cursor-pointer"
                  >
                    {savingId === order.id ? "Saving..." : "Update Order"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
