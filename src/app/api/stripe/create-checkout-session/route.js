import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

export async function POST(req) {
  try {
    const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
    if (!secretKey) {
      return new Response(
        JSON.stringify({
          error:
            "Stripe is not configured yet. Please add STRIPE_SECRET_KEY to .env.local and restart the dev server.",
        }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const body = await req.json();
    const { items = [], orderNumber, customerEmail, userId } = body || {};

    if (!Array.isArray(items) || items.length === 0) {
      return new Response(
        JSON.stringify({ error: "Your bag is empty." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    if (!orderNumber || !customerEmail) {
      return new Response(
        JSON.stringify({ error: "Missing order number or customer email." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Fetch authoritative prices from Supabase public catalog so prices cannot be spoofed
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );

    const productIds = items
      .map((it) => it.id)
      .filter((id) => id !== undefined && id !== null);

    const { data: dbProducts, error: dbErr } = await supabase
      .from("products")
      .select("id, name, price, is_purchasable, img_src")
      .in("id", productIds);

    if (dbErr) {
      return new Response(
        JSON.stringify({ error: "Failed to verify product prices: " + dbErr.message }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const productMap = new Map((dbProducts || []).map((p) => [String(p.id), p]));
    const lineItems = [];

    for (const item of items) {
      const dbProd = productMap.get(String(item.id));
      const authoritativePrice = Number(dbProd?.price);

      if (!dbProd || dbProd.is_purchasable === false || !Number.isFinite(authoritativePrice) || authoritativePrice <= 0) {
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
    }

    const reqOrigin =
      req.headers.get("origin") ||
      `${req.headers.get("x-forwarded-proto") || "http"}://${req.headers.get("host") || "localhost:3000"}`;

    const stripe = new Stripe(secretKey);

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: customerEmail,
      payment_method_types: ["card"],
      line_items: lineItems,
      client_reference_id: orderNumber,
      metadata: {
        order_number: orderNumber,
        user_id: userId || "",
      },
      success_url: `${reqOrigin}/checkout/success?session_id={CHECKOUT_SESSION_ID}&order=${encodeURIComponent(
        orderNumber
      )}`,
      cancel_url: `${reqOrigin}/checkout?cancelled=1&order=${encodeURIComponent(
        orderNumber
      )}`,
    });

    return new Response(
      JSON.stringify({ sessionId: session.id, url: session.url }),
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
