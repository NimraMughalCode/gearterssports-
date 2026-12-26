import { createSlice } from "@reduxjs/toolkit";

const CART_STORAGE_KEY = "gearters_shop_cart_v1";

function loadInitialCart() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistCart(items) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function makeCartKey(productId, size = "") {
  return `${productId}__${String(size || "").trim().toLowerCase()}`;
}

const cartSlice = createSlice({
  name: "cart",
  initialState: {
    items: [],
    isOpen: false,
    hydrated: false,
  },
  reducers: {
    hydrateCart(state) {
      state.items = loadInitialCart();
      state.hydrated = true;
    },
    openCart(state) {
      state.isOpen = true;
    },
    closeCart(state) {
      state.isOpen = false;
    },
    toggleCart(state) {
      state.isOpen = !state.isOpen;
    },
    addToCart(state, action) {
      const { product, size = "", quantity = 1 } = action.payload || {};
      if (!product || !product.id) return;

      const unitPrice = Number(product.price);
      if (!Number.isFinite(unitPrice) || unitPrice <= 0) return;

      const qtyToAdd = Math.max(1, parseInt(quantity, 10) || 1);
      const chosenSize =
        size ||
        (Array.isArray(product.available_sizes) && product.available_sizes.length > 0
          ? product.available_sizes[0]
          : "Standard");

      const key = makeCartKey(product.id, chosenSize);
      const existing = state.items.find((item) => item.key === key);

      if (existing) {
        existing.quantity += qtyToAdd;
      } else {
        state.items.push({
          key,
          id: product.id,
          name: product.name,
          slug: product.slug || product.id,
          article_no: product.article_no || "",
          img_src: product.img_src || "",
          price: unitPrice,
          compare_at_price: product.compare_at_price ? Number(product.compare_at_price) : null,
          size: chosenSize,
          subcategory: product.subcategory || "",
          quantity: qtyToAdd,
        });
      }

      persistCart(state.items);
    },
    updateCartQuantity(state, action) {
      const { key, quantity } = action.payload || {};
      const nextQty = parseInt(quantity, 10);
      if (!key) return;

      if (!Number.isFinite(nextQty) || nextQty <= 0) {
        state.items = state.items.filter((item) => item.key !== key);
      } else {
        const target = state.items.find((item) => item.key === key);
        if (target) {
          target.quantity = nextQty;
        }
      }
      persistCart(state.items);
    },
    removeFromCart(state, action) {
      const key = action.payload;
      state.items = state.items.filter((item) => item.key !== key);
      persistCart(state.items);
    },
    clearCart(state) {
      state.items = [];
      persistCart(state.items);
    },
  },
});

export const {
  hydrateCart,
  openCart,
  closeCart,
  toggleCart,
  addToCart,
  updateCartQuantity,
  removeFromCart,
  clearCart,
} = cartSlice.actions;

export const selectCartItems = (state) => state.cart?.items || [];
export const selectCartIsOpen = (state) => Boolean(state.cart?.isOpen);
export const selectCartCount = (state) =>
  (state.cart?.items || []).reduce((sum, item) => sum + (item.quantity || 0), 0);
export const selectCartSubtotal = (state) =>
  (state.cart?.items || []).reduce(
    (sum, item) => sum + Number(item.price || 0) * (item.quantity || 0),
    0
  );

export default cartSlice.reducer;
