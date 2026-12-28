import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

export async function POST(req) {
  try {
    const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
    if (!secretKey) {
      return new Response(
        JSON.stringify({ error: "STRIPE_SECRET_KEY is not configured" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const { sessionId } = await req.json();
    if (!sessionId) {
      return new Response(
        JSON.stringify({ error: "Missing sessionId" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const stripe = new Stripe(secretKey);
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (!session) {
      return new Response(
        JSON.stringify({ error: "Stripe session not found" }),
        { status: 404, headers: { "Content-Type": "application/json" } }
      );
    }

    const paid = session.payment_status === "paid";
    const orderNumber =
      session.metadata?.order_number || session.client_reference_id || "";
    let dbUpdated = false;
    let newlyConfirmed = false;
    let orderRecord = null;

    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (paid && serviceRoleKey && orderNumber) {
      const supabaseAdmin = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        serviceRoleKey,
        { auth: { persistSession: false } }
      );

      const { data: existing } = await supabaseAdmin
        .from("orders")
        .select("*, order_items(*)")
        .eq("order_number", orderNumber)
        .maybeSingle();

      if (existing) {
        if (existing.payment_status !== "paid") {
          const { data: updatedOrder, error: updateErr } = await supabaseAdmin
            .from("orders")
            .update({
              payment_status: "paid",
              status: "confirmed",
              stripe_session_id: session.id,
            })
            .eq("id", existing.id)
            .select("*, order_items(*)")
            .maybeSingle();

          if (!updateErr && updatedOrder) {
            dbUpdated = true;
            newlyConfirmed = true;
            orderRecord = updatedOrder;
          }
        } else {
          dbUpdated = true;
          orderRecord = existing;
        }
      }
    }

    return new Response(
      JSON.stringify({
        paid,
        paymentStatus: session.payment_status,
        orderNumber,
        customerEmail:
          session.customer_details?.email || session.customer_email || "",
        amountTotal: (session.amount_total || 0) / 100,
        dbUpdated,
        newlyConfirmed,
        missingServiceRoleKey: paid && !serviceRoleKey,
        order: orderRecord,
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Stripe verify-session error:", err);
    return new Response(
      JSON.stringify({ error: err.message || "Verification failed" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
