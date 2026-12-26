import { supabase } from "./supabaseClient";

export const ORDER_STATUS_STEPS = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
];

export const ORDER_STATUS_LABELS = {
  pending: "Order Placed",
  confirmed: "Confirmed",
  processing: "In Production / Packing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const ORDER_STATUS_COLORS = {
  pending: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  confirmed: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30",
  processing: "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30",
  shipped: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30",
  delivered: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  cancelled: "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30",
};

export const PAYMENT_STATUS_COLORS = {
  pending: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  paid: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  failed: "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30",
  refunded: "bg-gray-500/15 text-gray-700 dark:text-gray-300 border-gray-500/30",
};

export function generateOrderNumber() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `GS-${y}${m}${d}-${rand}`;
}

export async function getCustomerProfile(userId) {
  if (!userId) return null;
  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, phone, role, default_address, created_at")
    .eq("id", userId)
    .maybeSingle();

  // Fallback if default_address column has not been added yet
  if (error && (error.code === "42703" || error.message?.includes("default_address"))) {
    const fallback = await supabase
      .from("profiles")
      .select("id, email, full_name, phone, role, created_at")
      .eq("id", userId)
      .maybeSingle();
    if (fallback.error) throw new Error(fallback.error.message);
    return fallback.data;
  }

  if (error) throw new Error(error.message);
  return data;
}

export async function updateCustomerProfile(userId, { full_name, phone, default_address }) {
  if (!userId) throw new Error("Not signed in");

  const payload = {
    full_name: full_name ?? "",
    phone: phone ?? "",
    updated_at: new Date().toISOString(),
  };

  if (default_address !== undefined) {
    payload.default_address = default_address;
  }

  let { error } = await supabase.from("profiles").update(payload).eq("id", userId);

  if (error && (error.code === "42703" || error.message?.includes("default_address"))) {
    delete payload.default_address;
    const retry = await supabase.from("profiles").update(payload).eq("id", userId);
    error = retry.error;
  }

  if (error) throw new Error(error.message);
}

export async function createCustomerOrder({
  userId,
  customerEmail,
  shipping,
  items,
  paymentMethod = "stripe",
  stripeSessionId = "",
  orderNumber: providedOrderNumber = "",
  subtotal,
  shippingFee = 0,
}) {
  if (!userId) throw new Error("Please verify your email before placing an order.");
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("Your bag is empty.");
  }

  const orderNumber = providedOrderNumber || generateOrderNumber();
  const cleanSubtotal = Number(Number(subtotal || 0).toFixed(2));
  const cleanShipping = Number(Number(shippingFee || 0).toFixed(2));
  const cleanTotal = Number((cleanSubtotal + cleanShipping).toFixed(2));

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert([
      {
        order_number: orderNumber,
        user_id: userId,
        customer_email: customerEmail,
        customer_name: shipping.fullName.trim(),
        customer_phone: shipping.phone.trim(),
        shipping_address: shipping.address.trim(),
        shipping_city: shipping.city.trim(),
        shipping_state: (shipping.state || "").trim(),
        shipping_postal_code: (shipping.postalCode || "").trim(),
        shipping_country: shipping.country.trim(),
        order_notes: (shipping.notes || "").trim(),
        subtotal: cleanSubtotal,
        shipping_fee: cleanShipping,
        total_amount: cleanTotal,
        currency: "USD",
        payment_method: paymentMethod,
        stripe_session_id: stripeSessionId || "",
        payment_status: "pending",
        status: "pending",
      },
    ])
    .select("*")
    .single();

  if (orderError) {
    if (orderError.code === "42P01") {
      throw new Error(
        "Orders tables are not set up yet. Please run supabase_shop_orders_setup.sql in Supabase SQL Editor."
      );
    }
    throw new Error(orderError.message || "Failed to create order.");
  }

  const itemRows = items.map((item) => {
    const qty = Math.max(1, parseInt(item.quantity, 10) || 1);
    const unitPrice = Number(Number(item.price || 0).toFixed(2));
    return {
      order_id: order.id,
      product_id: typeof item.id === "number" ? item.id : null,
      product_name: item.name,
      product_slug: item.slug ? String(item.slug) : "",
      article_no: item.article_no || "",
      img_src: item.img_src || "",
      selected_size: item.size || "Standard",
      quantity: qty,
      unit_price: unitPrice,
      line_total: Number((unitPrice * qty).toFixed(2)),
    };
  });

  const { error: itemsError } = await supabase.from("order_items").insert(itemRows);
  if (itemsError) {
    throw new Error("Order created, but failed to save line items: " + itemsError.message);
  }

  // Save profile info silently for faster next checkout
  try {
    await updateCustomerProfile(userId, {
      full_name: shipping.fullName.trim(),
      phone: shipping.phone.trim(),
      default_address: {
        address: shipping.address.trim(),
        city: shipping.city.trim(),
        state: (shipping.state || "").trim(),
        postalCode: (shipping.postalCode || "").trim(),
        country: shipping.country.trim(),
      },
    });
  } catch (e) {
    console.warn("Non-critical profile auto-save warning:", e?.message);
  }

  return { order, items: itemRows };
}

export async function getCustomerOrders(userId) {
  if (!userId) return [];

  const { data, error } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    if (error.code === "42P01") {
      throw new Error(
        "Orders tables are not set up yet. Please run supabase_shop_orders_setup.sql in Supabase SQL Editor."
      );
    }
    throw new Error(error.message);
  }

  return data || [];
}

export async function getAllOrdersAdmin() {
  const { data, error } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .order("created_at", { ascending: false });

  if (error) {
    if (error.code === "42P01") {
      throw new Error(
        "Orders tables are not set up yet. Please run supabase_shop_orders_setup.sql in Supabase SQL Editor."
      );
    }
    throw new Error(error.message);
  }

  return data || [];
}

export async function updateOrderAdmin(orderId, { status, payment_status, tracking_number }) {
  const payload = {};
  if (status !== undefined) payload.status = status;
  if (payment_status !== undefined) payload.payment_status = payment_status;
  if (tracking_number !== undefined) payload.tracking_number = tracking_number;

  const { error } = await supabase.from("orders").update(payload).eq("id", orderId);
  if (error) throw new Error(error.message);
}
