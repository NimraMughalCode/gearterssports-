import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";
import { resolveOrCreateCustomerServer } from "@/app/utils/customerAccountServer";

function generateOrderNumber() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `GS-${y}${m}${d}-${rand}`;
}

export async function POST(req) {
  try {
    const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (!secretKey) {
      return new Response(
        JSON.stringify({
          error:
            "Stripe is not configured yet. Please add STRIPE_SECRET_KEY to environment variables.",
        }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    if (!serviceRoleKey) {
      return new Response(
        JSON.stringify({
          error:
            "SUPABASE_SERVICE_ROLE_KEY is missing. Please add it to environment variables for guest checkout.",
        }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const body = await req.json();
    const { items = [], customerEmail = "", shipping = {} } = body || {};

    const cleanEmail = String(customerEmail || "").trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return new Response(
        JSON.stringify({ error: "Please enter a valid email address." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    if (
      !shipping?.fullName?.trim() ||
      !shipping?.phone?.trim() ||
      !shipping?.address?.trim() ||
      !shipping?.city?.trim() ||
      !shipping?.country?.trim()
    ) {
      return new Response(
        JSON.stringify({ error: "Please fill in all required shipping details." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    if (!Array.isArray(items) || items.length === 0) {
      return new Response(
        JSON.stringify({ error: "Your bag is empty." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      serviceRoleKey,
      { auth: { persistSession: false } }
    );

    // 1. Fetch authoritative prices from Supabase catalog
    const productIds = items
      .map((it) => it.id)
      .filter((id) => id !== undefined && id !== null);

    const { data: dbProducts, error: dbErr } = await supabaseAdmin
      .from("products")
      .select("id, name, slug, article_no, price, is_purchasable, img_src")
      .in("id", productIds);

    if (dbErr) {
      return new Response(
        JSON.stringify({
          error: "Failed to verify product prices: " + dbErr.message,
        }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const productMap = new Map((dbProducts || []).map((p) => [String(p.id), p]));
    const lineItems = [];
    const orderItemRows = [];
    let calculatedSubtotal = 0;

    for (const item of items) {
      const dbProd = productMap.get(String(item.id));
      const authoritativePrice = Number(dbProd?.price);

      if (
        !dbProd ||
        dbProd.is_purchasable === false ||
        !Number.isFinite(authoritativePrice) ||
        authoritativePrice <= 0
      ) {
        return new Response(
          JSON.stringify({
            error: `Product "${item.name || item.id}" is currently unavailable for purchase.`,
          }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      const qty = Math.max(1, parseInt(item.quantity, 10) || 1);
      const imageUrl = dbProd.img_src || item.img_src || "";
      const validHttpsImg =
        typeof imageUrl === "string" && imageUrl.startsWith("http")
          ? [imageUrl]
          : [];

      const lineTotal = Number((authoritativePrice * qty).toFixed(2));
      calculatedSubtotal += lineTotal;

      lineItems.push({
        quantity: qty,
        price_data: {
          currency: "usd",
          unit_amount: Math.round(authoritativePrice * 100),
          product_data: {
            name: dbProd.name || item.name,
            description: item.size ? `Size / Weight: ${item.size}` : undefined,
            images: validHttpsImg,
          },
        },
      });

      orderItemRows.push({
        product_id: typeof dbProd.id === "number" ? dbProd.id : null,
        product_name: dbProd.name || item.name,
        product_slug: dbProd.slug ? String(dbProd.slug) : String(item.slug || ""),
        article_no: dbProd.article_no || item.article_no || "",
        img_src: imageUrl,
        selected_size: item.size || "Standard",
        quantity: qty,
        unit_price: Number(authoritativePrice.toFixed(2)),
        line_total: lineTotal,
      });
    }

    // 2. Find or silently create customer account for this email (zero OTP needed at checkout!)
    const resolvedUserId = await resolveOrCreateCustomerServer(supabaseAdmin, {
      email: cleanEmail,
      fullName: shipping.fullName,
      phone: shipping.phone,
      shipping,
    });

    const reqOrigin =
      req.headers.get("origin") ||
      `${req.headers.get("x-forwarded-proto") || "http"}://${
        req.headers.get("host") || "localhost:3000"
      }`;

    const orderNumber = generateOrderNumber();
    const stripe = new Stripe(secretKey);

    // 3. Create Stripe Checkout Session
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: cleanEmail,
      line_items: lineItems,
      client_reference_id: orderNumber,
      metadata: {
        order_number: orderNumber,
        user_id: resolvedUserId,
        store_origin: reqOrigin,
      },
      success_url: `${reqOrigin}/checkout/success?session_id={CHECKOUT_SESSION_ID}&order=${encodeURIComponent(
        orderNumber
      )}`,
      cancel_url: `${reqOrigin}/checkout?cancelled=1&order=${encodeURIComponent(
        orderNumber
      )}`,
    });

    // 4. Persist pending order + items in Supabase server-side
    const cleanTotal = Number(calculatedSubtotal.toFixed(2));
    const { data: orderRow, error: orderInsertErr } = await supabaseAdmin
      .from("orders")
      .insert([
        {
          order_number: orderNumber,
          user_id: resolvedUserId,
          customer_email: cleanEmail,
          customer_name: shipping.fullName.trim(),
          customer_phone: shipping.phone.trim(),
          shipping_address: shipping.address.trim(),
          shipping_city: shipping.city.trim(),
          shipping_state: (shipping.state || "").trim(),
          shipping_postal_code: (shipping.postalCode || "").trim(),
          shipping_country: shipping.country.trim(),
          order_notes: (shipping.notes || "").trim(),
          subtotal: cleanTotal,
          shipping_fee: 0,
          total_amount: cleanTotal,
          currency: "USD",
          payment_method: "stripe",
          stripe_session_id: session.id,
          payment_status: "pending",
          status: "pending",
        },
      ])
      .select("id")
      .single();

    if (orderInsertErr) {
      throw new Error("Failed to save order: " + orderInsertErr.message);
    }

    const { error: itemsInsertErr } = await supabaseAdmin
      .from("order_items")
      .insert(orderItemRows.map((row) => ({ ...row, order_id: orderRow.id })));

    if (itemsInsertErr) {
      throw new Error("Order saved, but line items failed: " + itemsInsertErr.message);
    }

    return new Response(
      JSON.stringify({ sessionId: session.id, url: session.url, orderNumber }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Stripe create-checkout-session error:", err);
    return new Response(
      JSON.stringify({ error: err.message || "Stripe checkout failed" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
