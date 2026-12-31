"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "@iconify/react";
import toast from "react-hot-toast";
import { supabase } from "@/app/utils/supabaseClient";
import { getProducts } from "@/app/utils/adminAPI";
import { formatPrice } from "@/app/utils/storeConfig";
import {
  ArrowLeft,
  Check,
  Copy,
  FileText,
  Image as ImageIcon,
  Plus,
  Send,
  Trash2,
  Upload,
} from "lucide-react";

const emptyItem = () => ({
  product_id: null,
  product_name: "",
  selected_size: "",
  quantity: 1,
  unit_price: "",
  img_src: "",
});

export default function CreateCustomInvoicePage() {
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [shippingCity, setShippingCity] = useState("");
  const [shippingState, setShippingState] = useState("");
  const [shippingPostalCode, setShippingPostalCode] = useState("");
  const [shippingCountry, setShippingCountry] = useState("");
  const [shippingFee, setShippingFee] = useState("0");
  const [orderNotes, setOrderNotes] = useState("");
  const [sendEmail, setSendEmail] = useState(true);

  const [items, setItems] = useState([emptyItem()]);
  const [attachments, setAttachments] = useState([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createdInvoice, setCreatedInvoice] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    getProducts()
      .then((list) => setCatalogProducts(list || []))
      .catch(() => {});
  }, []);

  const subtotal = useMemo(() => {
    return items.reduce((sum, it) => {
      const q = Math.max(1, parseInt(it.quantity, 10) || 1);
      const p = Number(it.unit_price || 0);
      return sum + (Number.isFinite(p) && p > 0 ? p * q : 0);
    }, 0);
  }, [items]);

  const totalAmount =
    subtotal + Math.max(0, Number(shippingFee || 0) || 0);

  const uploadImageToStorage = async (file) => {
    const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const filePath = `custom-invoices/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 7)}-${safeName}`;

    const { error } = await supabase.storage
      .from("product-images")
      .upload(filePath, file);

    if (error) throw new Error(error.message);

    const {
      data: { publicUrl },
    } = supabase.storage.from("product-images").getPublicUrl(filePath);
    return publicUrl;
  };

  const handleItemImageUpload = async (idx, file) => {
    if (!file) return;
    const toastId = toast.loading("Uploading item photo...");
    try {
      const url = await uploadImageToStorage(file);
      setItems((prev) =>
        prev.map((row, i) => (i === idx ? { ...row, img_src: url } : row))
      );
      toast.success("Item image uploaded", { id: toastId });
    } catch (err) {
      toast.error(err.message || "Upload failed", { id: toastId });
    }
  };

  const handleAttachmentUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingFiles(true);
    const toastId = toast.loading(`Uploading ${files.length} mockup(s)...`);
    try {
      const urls = [];
      for (const file of files) {
        const u = await uploadImageToStorage(file);
        urls.push(u);
      }
      setAttachments((prev) => [...prev, ...urls]);
      toast.success("Mockup images added!", { id: toastId });
    } catch (err) {
      toast.error(err.message || "Upload failed", { id: toastId });
    } finally {
      setUploadingFiles(false);
      e.target.value = "";
    }
  };

  const handlePickCatalogProduct = (idx, prodId) => {
    if (!prodId) return;
    const found = catalogProducts.find((p) => String(p.id) === String(prodId));
    if (!found) return;
    setItems((prev) =>
      prev.map((row, i) =>
        i === idx
          ? {
              ...row,
              product_id: found.id,
              product_name: found.name,
              unit_price: found.price ? String(found.price) : row.unit_price,
              selected_size:
                Array.isArray(found.available_sizes) &&
                found.available_sizes.length > 0
                  ? found.available_sizes[0]
                  : row.selected_size || "Custom",
              img_src: found.img_src || row.img_src,
            }
          : row
      )
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = customerEmail.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return toast.error("Please enter a valid customer email.");
    }

    for (const it of items) {
      if (!it.product_name.trim()) {
        return toast.error("Every line item needs a product/item title.");
      }
      if (!(Number(it.unit_price) > 0)) {
        return toast.error(
          `Enter a valid USD price for "${it.product_name.trim()}".`
        );
      }
    }

    setSubmitting(true);
    const toastId = toast.loading("Creating custom invoice...");

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        throw new Error("Admin session expired. Please sign in again.");
      }

      const res = await fetch("/api/admin/invoices", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          customerEmail: cleanEmail,
          customerName,
          customerPhone,
          shippingAddress,
          shippingCity,
          shippingState,
          shippingPostalCode,
          shippingCountry,
          orderNotes,
          shippingFee: Number(shippingFee || 0) || 0,
          attachments,
          items,
          sendEmail,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to create custom invoice.");
      }

      setCreatedInvoice(data);
      toast.success(
        sendEmail
          ? `Invoice ${data.order.order_number} created & emailed!`
          : `Invoice ${data.order.order_number} created!`,
        { id: toastId }
      );
    } catch (err) {
      toast.error(err.message || "Failed to create invoice", { id: toastId });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyPayUrl = async () => {
    if (!createdInvoice?.payUrl) return;
    await navigator.clipboard.writeText(createdInvoice.payUrl);
    setCopied(true);
    toast.success("Payment link copied!");
    setTimeout(() => setCopied(false), 2500);
  };

  if (createdInvoice) {
    return (
      <div className="max-w-2xl mx-auto py-8 space-y-6">
        <div className="bg-gray-900 border border-emerald-500/40 rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
              <Check className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">
                Custom Invoice {createdInvoice.order.order_number} Created
              </h1>
              <p className="text-xs text-gray-400">
                Customer account ready for{" "}
                <strong className="text-white">
                  {createdInvoice.order.customer_email}
                </strong>
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-black/50 border border-gray-800 space-y-2">
            <p className="text-xs uppercase tracking-wider font-semibold text-gray-400">
              Shareable Payment Link (Never Expires — Send via Email or WhatsApp)
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={createdInvoice.payUrl}
                className="flex-1 p-2.5 rounded-lg bg-gray-900 border border-gray-700 text-xs text-yellow-300 font-mono"
              />
              <button
                type="button"
                onClick={handleCopyPayUrl}
                className="px-4 py-2 rounded-lg bg-yellow-500 hover:bg-yellow-400 text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? "Copied" : "Copy Link"}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/admin/orders"
              className="px-5 py-2.5 rounded-lg bg-white text-black text-xs font-bold"
            >
              View All Customer Orders
            </Link>
            <button
              type="button"
              onClick={() => {
                setCreatedInvoice(null);
                setCustomerEmail("");
                setCustomerName("");
                setCustomerPhone("");
                setShippingAddress("");
                setShippingCity("");
                setShippingState("");
                setShippingPostalCode("");
                setShippingCountry("");
                setShippingFee("0");
                setOrderNotes("");
                setItems([emptyItem()]);
                setAttachments([]);
              }}
              className="px-5 py-2.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-yellow-400 border border-yellow-500/30 text-xs font-bold cursor-pointer"
            >
              + Create Another Invoice
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-800">
        <div>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-400 hover:text-yellow-400 mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Customer Orders
          </Link>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <FileText className="w-6 h-6 text-yellow-400" />
            Create Custom Order / Invoice
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Private line items saved directly to the customer&apos;s order — never shown on the public website or shop catalog.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 1. CUSTOMER DETAILS */}
        <section className="bg-gray-900 border border-yellow-500/35 rounded-xl p-5 space-y-4">
          <div>
            <h2 className="text-base font-bold text-yellow-400">
              1. Customer &amp; Shipping Details
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Only Customer Email is required. If shipping is left blank, the customer fills it when clicking Pay with Stripe.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase mb-1">
                Customer Email *
              </label>
              <input
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="client@gymclub.com"
                className="w-full p-2.5 rounded bg-gray-800 border border-yellow-500/40 text-sm text-white outline-none focus:border-yellow-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase mb-1">
                Customer / Club Name
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Optional"
                className="w-full p-2.5 rounded bg-gray-800 border border-gray-700 text-sm text-white outline-none focus:border-yellow-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase mb-1">
                Phone / WhatsApp
              </label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Optional"
                className="w-full p-2.5 rounded bg-gray-800 border border-gray-700 text-sm text-white outline-none focus:border-yellow-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-1">
            <input
              type="text"
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              placeholder="Street Address (optional)"
              className="md:col-span-2 p-2.5 rounded bg-gray-800 border border-gray-700 text-xs text-white outline-none focus:border-yellow-400"
            />
            <input
              type="text"
              value={shippingCity}
              onChange={(e) => setShippingCity(e.target.value)}
              placeholder="City (optional)"
              className="p-2.5 rounded bg-gray-800 border border-gray-700 text-xs text-white outline-none focus:border-yellow-400"
            />
            <input
              type="text"
              value={shippingCountry}
              onChange={(e) => setShippingCountry(e.target.value)}
              placeholder="Country (optional)"
              className="p-2.5 rounded bg-gray-800 border border-gray-700 text-xs text-white outline-none focus:border-yellow-400"
            />
          </div>
        </section>

        {/* 2. CUSTOM LINE ITEMS */}
        <section className="bg-gray-900 border border-yellow-500/35 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-yellow-400">
                2. Custom Invoice Line Items
              </h2>
              <p className="text-xs text-gray-400">
                Type custom items directly (no need to create a catalog product first) or quick-fill from an existing product.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setItems((prev) => [...prev, emptyItem()])}
              className="px-3.5 py-2 rounded-lg bg-yellow-500 hover:bg-yellow-400 text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" /> Add Line Item
            </button>
          </div>

          <div className="space-y-4">
            {items.map((item, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-gray-800/70 border border-gray-700 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-yellow-300 uppercase">
                    Line Item #{idx + 1}
                  </span>

                  <div className="flex items-center gap-2">
                    <select
                      value=""
                      onChange={(e) => handlePickCatalogProduct(idx, e.target.value)}
                      className="p-1.5 rounded bg-gray-900 border border-gray-700 text-xs text-gray-300 max-w-[230px]"
                    >
                      <option value="">Quick-fill from existing product...</option>
                      {catalogProducts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} {p.price ? `($${p.price})` : ""}
                        </option>
                      ))}
                    </select>

                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setItems((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="p-1.5 rounded bg-red-600/20 text-red-400 hover:bg-red-600/30 cursor-pointer"
                        title="Remove line item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="md:col-span-5">
                    <label className="block text-[11px] text-gray-400 uppercase font-semibold mb-1">
                      Item Name / Custom Spec *
                    </label>
                    <input
                      type="text"
                      required
                      value={item.product_name}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, product_name: e.target.value } : row
                          )
                        )
                      }
                      placeholder="e.g. Custom Gold Cowhide Boxing Gloves (Team Logo)"
                      className="w-full p-2 rounded bg-gray-900 border border-gray-700 text-sm text-white outline-none focus:border-yellow-400"
                    />
                  </div>

                  <div className="md:col-span-3">
                    <label className="block text-[11px] text-gray-400 uppercase font-semibold mb-1">
                      Size / Color / Spec
                    </label>
                    <input
                      type="text"
                      value={item.selected_size}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, selected_size: e.target.value } : row
                          )
                        )
                      }
                      placeholder="e.g. 14oz / Black-Gold"
                      className="w-full p-2 rounded bg-gray-900 border border-gray-700 text-sm text-white outline-none focus:border-yellow-400"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-[11px] text-gray-400 uppercase font-semibold mb-1">
                      Qty *
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={item.quantity}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, quantity: e.target.value } : row
                          )
                        )
                      }
                      className="w-full p-2 rounded bg-gray-900 border border-gray-700 text-sm text-white outline-none focus:border-yellow-400"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-[11px] text-gray-400 uppercase font-semibold mb-1">
                      Unit Price ($) *
                    </label>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      value={item.unit_price}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, unit_price: e.target.value } : row
                          )
                        )
                      }
                      placeholder="120.00"
                      className="w-full p-2 rounded bg-gray-900 border border-gray-700 text-sm text-white outline-none focus:border-yellow-400"
                    />
                  </div>
                </div>

                {/* Optional item thumbnail upload / URL */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {item.img_src && (
                    <img
                      src={item.img_src}
                      alt="Item preview"
                      className="w-11 h-11 rounded object-cover border border-yellow-500/40 bg-white"
                    />
                  )}
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-gray-900 hover:bg-gray-700 border border-gray-700 text-xs text-gray-300 cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-yellow-400" />
                    Upload Item Photo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) =>
                        handleItemImageUpload(idx, e.target.files?.[0])
                      }
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={item.img_src}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, img_src: e.target.value } : row
                        )
                      )
                    }
                    placeholder="Or paste item image URL (optional)"
                    className="flex-1 min-w-[200px] p-1.5 rounded bg-gray-900 border border-gray-700 text-xs text-gray-300"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 3. NOTES, SHIPPING FEE & MOCKUP IMAGES */}
        <section className="bg-gray-900 border border-yellow-500/35 rounded-xl p-5 space-y-4">
          <h2 className="text-base font-bold text-yellow-400">
            3. Notes, Shipping &amp; Mockup Images
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-gray-300 uppercase mb-1">
                Order Notes / Custom Specs (Visible on Customer Invoice)
              </label>
              <textarea
                rows={3}
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="Custom embroidery placement, leather color specs, estimated production lead time..."
                className="w-full p-2.5 rounded bg-gray-800 border border-gray-700 text-sm text-white outline-none focus:border-yellow-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase mb-1">
                Shipping Fee (USD)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={shippingFee}
                onChange={(e) => setShippingFee(e.target.value)}
                className="w-full p-2.5 rounded bg-gray-800 border border-gray-700 text-sm text-white outline-none focus:border-yellow-400"
              />

              <div className="mt-4 p-3 rounded-lg bg-black/50 border border-gray-800 space-y-1 text-xs">
                <div className="flex justify-between text-gray-400">
                  <span>Subtotal:</span>
                  <span>{formatPrice(subtotal) || "$0"}</span>
                </div>
                <div className="flex justify-between text-base font-extrabold text-yellow-400 pt-1 border-t border-gray-800">
                  <span>Invoice Total:</span>
                  <span>{formatPrice(totalAmount) || "$0"}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Reference Mockup Images */}
          <div className="space-y-2 pt-2 border-t border-gray-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-300 uppercase flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-yellow-400" />
                Reference / Mockup Images (Optional)
              </span>
              <label className="px-3 py-1.5 rounded bg-gray-800 hover:bg-gray-700 border border-yellow-500/40 text-xs text-yellow-300 font-semibold cursor-pointer flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5" />
                {uploadingFiles ? "Uploading..." : "Upload Mockups"}
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleAttachmentUpload}
                  className="hidden"
                />
              </label>
            </div>

            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-3 pt-2">
                {attachments.map((url, idx) => (
                  <div
                    key={idx}
                    className="relative w-20 h-20 rounded-lg overflow-hidden border border-yellow-500/40 bg-black"
                  >
                    <img
                      src={url}
                      alt={`Mockup ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setAttachments((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-0.5 text-[10px]"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* SUBMIT */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gray-900 border border-gray-800 rounded-xl p-5">
          <label className="flex items-center gap-2.5 text-sm text-gray-200 cursor-pointer">
            <input
              type="checkbox"
              checked={sendEmail}
              onChange={(e) => setSendEmail(e.target.checked)}
              className="accent-yellow-400 w-4 h-4"
            />
            Send invoice email with Stripe &ldquo;Pay Now&rdquo; button to customer immediately
          </label>

          <button
            type="submit"
            disabled={submitting || uploadingFiles}
            className="px-7 py-3 rounded-lg bg-yellow-500 hover:bg-yellow-400 disabled:opacity-50 text-black font-bold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg"
          >
            <Send className="w-4 h-4" />
            {submitting
              ? "Creating Invoice..."
              : `Create Invoice (${formatPrice(totalAmount) || "$0"})`}
          </button>
        </div>
      </form>
    </div>
  );
}
