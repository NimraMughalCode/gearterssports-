"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  ArrowRight,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  closeCart,
  hydrateCart,
  removeFromCart,
  selectCartCount,
  selectCartIsOpen,
  selectCartItems,
  selectCartSubtotal,
  updateCartQuantity,
} from "@/ReduxToolkit/CartSlice";
import { formatPrice } from "@/app/utils/storeConfig";
import { useStoreMode } from "@/context/StoreModeContext";
import toast from "react-hot-toast";

export default function CartDrawer() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { shopHomePath, isShopHostMode } = useStoreMode();
  const isOpen = useSelector(selectCartIsOpen);
  const items = useSelector(selectCartItems);
  const count = useSelector(selectCartCount);
  const subtotal = useSelector(selectCartSubtotal);

  useEffect(() => {
    dispatch(hydrateCart());
  }, [dispatch]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") dispatch(closeCart());
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, dispatch]);

  if (!isOpen) return null;

  const handleCheckoutClick = () => {
    dispatch(closeCart());
    router.push("/checkout");
  };

  return (
    <div className="fixed inset-0 z-[100] flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-xs transition-opacity"
        onClick={() => dispatch(closeCart())}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <aside
        className="relative z-10 w-full max-w-md bg-[#FAF7F2] text-[#18181B] h-full shadow-2xl border-l border-[#E6D9C2] flex flex-col"
        aria-label="Shopping cart"
      >
        {/* Top Header */}
        <div className="px-6 py-5 border-b border-[#E8DEC8] bg-white/80 backdrop-blur-md flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#C67D00]/12 border border-[#C67D00]/30 flex items-center justify-center text-[#C67D00]">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-heading text-lg font-bold text-[#18181B] leading-tight">
                Your Gear Bag
              </h2>
              <p className="text-xs text-[#6B5E4C]">
                {count} {count === 1 ? "item" : "items"} ready for dispatch
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => dispatch(closeCart())}
            className="w-9 h-9 rounded-full border border-[#E6D9C2] bg-white hover:bg-[#F4EFE6] text-[#18181B] flex items-center justify-center transition"
            aria-label="Close cart"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
              <div className="w-16 h-16 rounded-2xl bg-[#F4EFE6] border border-[#E6D9C2] flex items-center justify-center text-[#C67D00] mb-4">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <h3 className="font-editorial text-2xl font-semibold text-[#18181B] mb-2">
                Your bag is empty
              </h3>
              <p className="text-sm text-[#6B5E4C] max-w-xs mb-6 leading-relaxed">
                Explore our priced ready-to-buy boxing gloves, headgear, and fight gear.
              </p>
              <Link
                href={shopHomePath}
                onClick={() => dispatch(closeCart())}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#18181B] text-white keep-white text-xs font-semibold uppercase tracking-[0.15em] hover:bg-[#C67D00] transition"
              >
                Browse Ready Gear <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            items.map((item) => {
              const itemHref = isShopHostMode
                ? `/products/${item.slug || item.id}`
                : `/products/${item.slug || item.id}?shop=1`;
              return (
              <div
                key={item.key}
                className="flex gap-4 p-3.5 rounded-2xl bg-white border border-[#EAE0CE] shadow-xs"
              >
                <Link
                  href={itemHref}
                  onClick={() => dispatch(closeCart())}
                  className="w-20 h-20 rounded-xl bg-white border border-[#EFE6D6] overflow-hidden shrink-0 flex items-center justify-center p-1.5"
                >
                  <img
                    src={item.img_src || "/images/placeholder.png"}
                    alt={item.name}
                    className="w-full h-full object-contain"
                  />
                </Link>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={itemHref}
                        onClick={() => dispatch(closeCart())}
                        className="font-heading text-sm font-bold text-[#18181B] hover:text-[#C67D00] line-clamp-1 transition"
                      >
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => dispatch(removeFromCart(item.key))}
                        className="text-[#8C7F6A] hover:text-red-600 transition p-0.5 shrink-0"
                        title="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      {item.size && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#F4EFE6] text-[#5E5241] border border-[#E6D9C2]">
                          Size: {item.size}
                        </span>
                      )}
                      {item.article_no && (
                        <span className="text-[11px] font-mono text-[#8C7F6A]">
                          #{item.article_no}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    {/* Quantity Controls */}
                    <div className="inline-flex items-center rounded-full border border-[#E0D3BC] bg-[#FAF7F2]">
                      <button
                        type="button"
                        onClick={() =>
                          dispatch(
                            updateCartQuantity({
                              key: item.key,
                              quantity: item.quantity - 1,
                            })
                          )
                        }
                        className="w-7 h-7 flex items-center justify-center text-[#18181B] hover:text-[#C67D00] transition"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-bold text-[#18181B] min-w-[26px] text-center">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          dispatch(
                            updateCartQuantity({
                              key: item.key,
                              quantity: item.quantity + 1,
                            })
                          )
                        }
                        className="w-7 h-7 flex items-center justify-center text-[#18181B] hover:text-[#C67D00] transition"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right">
                      <p className="text-sm font-bold text-[#18181B]">
                        {formatPrice(item.price * item.quantity)}
                      </p>
                      {item.quantity > 1 && (
                        <p className="text-[10px] text-[#8C7F6A]">
                          {formatPrice(item.price)} each
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
            })
          )}
        </div>

        {/* Footer Summary */}
        {items.length > 0 && (
          <div className="p-6 border-t border-[#E8DEC8] bg-white space-y-4">
            <div className="flex items-center gap-2 text-xs text-[#6B5E4C] bg-[#FAF7F2] px-3 py-2 rounded-xl border border-[#EAE0CE]">
              <Sparkles className="w-4 h-4 text-[#C67D00] shrink-0" />
              <span>Factory-direct craft • Worldwide express dispatch</span>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-sm text-[#6B5E4C]">
                <span>Subtotal ({count} items)</span>
                <span className="font-bold text-lg text-[#18181B]">
                  {formatPrice(subtotal)}
                </span>
              </div>
              <p className="text-[11px] text-[#8C7F6A]">
                Shipping and taxes calculated at verified checkout.
              </p>
            </div>

            <button
              type="button"
              onClick={handleCheckoutClick}
              className="w-full py-3.5 px-6 rounded-full bg-[#18181B] hover:bg-[#C67D00] text-white keep-white text-xs font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-2 transition shadow-lg cursor-pointer"
            >
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#8C7F6A]">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Fast guest checkout &bull; Instant order tracking</span>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
