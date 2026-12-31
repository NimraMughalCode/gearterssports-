import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

export async function POST(req) {
  try {
    const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (!secretKey || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ error: "Stripe or Supabase server keys missing." }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const { orderNumber, token, shipping = {} } = await req.json();
    if (!orderNumber || !token) {
      return new Response(
        JSON.stringify({ error: "Invalid invoice credentials." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      serviceRoleKey,
      { auth: { persistSession: false } }
    );

    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .select("*, order_items(*)")
      .eq("order_number", orderNumber)
      .eq("invoice_token", token)
      .maybeSingle();

    if (error || !order) {
      return new Response(
        JSON.stringify({ error: "Invoice not found or link is invalid." }),
        { status: 404, headers: { "Content-Type": "application/json" } }
      );
    }

    if (order.payment_status === "paid") {
      return new Response(
        JSON.stringify({ error: "This invoice has already been paid." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const finalName = String(shipping.fullName || order.customer_name || "").trim();
    const finalPhone = String(shipping.phone || order.customer_phone || "").trim();
    const finalAddr = String(shipping.address || order.shipping_address || "").trim();
    const finalCity = String(shipping.city || order.shipping_city || "").trim();
    const finalState = String(shipping.state ?? order.shipping_state ?? "").trim();
    const finalPostal = String(
      shipping.postalCode ?? order.shipping_postal_code ?? ""
    ).trim();
    const finalCountry = String(
      shipping.country || order.shipping_country || ""
    ).trim();

    if (!finalName || !finalPhone || !finalAddr || !finalCity || !finalCountry) {
      return new Response(
        JSON.stringify({
          error: "Please fill in your name, phone, and shipping address before paying.",
        }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Update customer shipping details on the order
    await supabaseAdmin
      .from("orders")
      .update({
        customer_name: finalName,
        customer_phone: finalPhone,
        shipping_address: finalAddr,
        shipping_city: finalCity,
        shipping_state: finalState,
        shipping_postal_code: finalPostal,
        shipping_country: finalCountry,
      })
      .eq("id", order.id);

    const lineItems = (order.order_items || []).map((item) => {
      const validHttpsImg =
        typeof item.img_src === "string" && item.img_src.startsWith("http")
          ? [item.img_src]
          : [];
      return {
        quantity: Math.max(1, parseInt(item.quantity, 10) || 1),
        price_data: {
          currency: "usd",
          unit_amount: Math.round(Number(item.unit_price || 0) * 100),
          product_data: {
            name: item.product_name,
            description: item.selected_size
              ? `Spec / Size: ${item.selected_size}`
              : undefined,
            images: validHttpsImg,
          },
        },
      };
    });

    if (Number(order.shipping_fee || 0) > 0) {
      lineItems.push({
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: Math.round(Number(order.shipping_fee) * 100),
          product_data: {
            name: "Express Worldwide Shipping",
          },
        },
      });
    }

    const reqOrigin =
      req.headers.get("origin") ||
      `${req.headers.get("x-forwarded-proto") || "http"}://${
        req.headers.get("host") || "localhost:3000"
      }`;

    const stripe = new Stripe(secretKey);
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: order.customer_email,
      line_items: lineItems,
      client_reference_id: order.order_number,
      metadata: {
        order_number: order.order_number,
        user_id: order.user_id || "",
        store_origin: reqOrigin,
        order_type: "custom_invoice",
      },
      success_url: `${reqOrigin}/checkout/success?session_id={CHECKOUT_SESSION_ID}&order=${encodeURIComponent(
        order.order_number
      )}`,
      cancel_url: `${reqOrigin}/invoice/${encodeURIComponent(
        order.order_number
      )}?token=${encodeURIComponent(token)}&cancelled=1`,
    });

    await supabaseAdmin
      .from("orders")
      .update({ stripe_session_id: session.id })
      .eq("id", order.id);

    return new Response(
      JSON.stringify({ sessionId: session.id, url: session.url }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Custom invoice payment error:", err);
    return new Response(
      JSON.stringify({ error: err.message || "Could not start payment." }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
