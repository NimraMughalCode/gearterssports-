"use client";

import React from "react";
import Link from "next/link";
import { useDispatch } from "react-redux";
import { ShoppingBag, Check } from "lucide-react";
import { useStoreMode } from "@/context/StoreModeContext";
import { addToCart, openCart } from "@/ReduxToolkit/CartSlice";
import { formatPrice, isProductShopReady } from "@/app/utils/storeConfig";
import toast from "react-hot-toast";

const ProductCard = ({ product }) => {
  const dispatch = useDispatch();
  const { isShopMode, isShopHostMode } = useStoreMode();

  const baseProductPath = `/products/${product.slug || product.id}`;
  const productHref =
    isShopMode && !isShopHostMode ? `${baseProductPath}?shop=1` : baseProductPath;
  const fullProductUrl = `https://www.gearterssports.com${baseProductPath}`;

  const shopReady = isShopMode && isProductShopReady(product);
  const hasCompareAt =
    shopReady &&
    product.compare_at_price &&
    Number(product.compare_at_price) > Number(product.price);
  const defaultSize =
    Array.isArray(product.available_sizes) && product.available_sizes.length > 0
      ? product.available_sizes[0]
      : "Standard";

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dispatch(addToCart({ product, size: defaultSize, quantity: 1 }));
    dispatch(openCart());
    toast.success(`${product.name} (${defaultSize}) added to bag`, {
      icon: <Check className="w-4 h-4 text-emerald-600" />,
    });
  };

  return (
    <div className="dark:bg-[#111] bg-white border rounded-xl border-[#FCA600]/40 hover:border-[#FCA600] text-current w-full max-w-full shadow-md hover:shadow-[0_8px_25px_rgba(198,125,0,0.18)] dark:hover:shadow-[#FCA600]/20 flex flex-col overflow-hidden transition-all duration-300 hover:scale-[1.02]">
      {/* Clickable Card Body linking to Product Page */}
      <Link href={productHref} className="flex flex-col flex-1 cursor-pointer">
        <div
          className="bg-white w-full aspect-square overflow-hidden relative select-none"
          onContextMenu={(e) => e.preventDefault()}
        >
          {/* Product Image */}
          <img
            src={product.img_src}
            alt={`${product.name} - Art No. ${product.article_no}`}
            draggable={false}
            className="w-full h-full object-contain pointer-events-none"
          />

          {/* Discount / Ready-to-Buy Pill in Shop Mode */}
          {shopReady && (
            <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#18181B]/90 text-white keep-white text-[10px] font-bold uppercase tracking-wider shadow">
              {hasCompareAt
                ? `Save ${Math.round(
                    ((Number(product.compare_at_price) - Number(product.price)) /
                      Number(product.compare_at_price)) *
                      100
                  )}%`
                : "In Stock"}
            </div>
          )}

          {/* Watermark */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <img
              src="/logo-trans.png"
              alt=""
              aria-hidden="true"
              className="w-full opacity-[0.1]"
            />
          </div>
        </div>

        {/* Content */}
        <div className="p-3.5 flex flex-col flex-1">
          <h3 className="text-[#C67D00] dark:text-[#FCA600] text-sm md:text-base uppercase font-bold tracking-wide line-clamp-1">
            {product.name}
          </h3>

          {shopReady && (
            <div className="flex items-baseline gap-2 mt-1.5">
              <span className="text-base md:text-lg font-extrabold text-[#18181B] dark:text-white">
                {formatPrice(product.price)}
              </span>
              {hasCompareAt && (
                <span className="text-xs text-[#8C7F6A] line-through">
                  {formatPrice(product.compare_at_price)}
                </span>
              )}
            </div>
          )}

          <p className="text-[12px] dark:text-gray-300 text-stone-600 leading-relaxed mt-1 line-clamp-2">
            {product.description}
          </p>
        </div>
      </Link>

      {/* Primary Action Button: Add to Cart on Shop, WhatsApp Inquiry on B2B Showcase */}
      {shopReady ? (
        <button
          type="button"
          onClick={handleAddToCart}
          className="bg-[#18181B] hover:bg-[#C67D00] text-white keep-white font-bold text-center py-2.5 text-xs md:text-sm tracking-wider cursor-pointer transition-all duration-200 border-none outline-none flex items-center justify-center gap-2"
        >
          <ShoppingBag className="w-4 h-4 text-[#FCA600]" />
          ADD TO BAG
        </button>
      ) : (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            const message = `Hello, I'm interested in ${product.name} Article No: ${product.article_no}.\n\n${product.description}\n\nCheck it out here: ${fullProductUrl}`;
            window.open(
              `https://wa.me/923279988069?text=${encodeURIComponent(message)}`,
              "_blank"
            );
          }}
          className="bg-[#FCA600] text-black font-bold text-center py-2.5 text-xs md:text-sm tracking-wider cursor-pointer hover:bg-yellow-500 transition-all duration-200 border-none outline-none"
        >
          INQUIRE NOW →
        </button>
      )}
    </div>
  );
};

export default ProductCard;
