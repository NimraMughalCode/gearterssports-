import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";
import { sendOrderConfirmationEmails } from "@/app/utils/orderEmails";

export async function POST(req) {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();

  if (!secretKey || !webhookSecret) {
    return new Response("Stripe webhook env not configured", { status: 400 });
  }

  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return new Response("Missing stripe-signature", { status: 400 });
  }

  const stripe = new Stripe(secretKey);
  const rawBody = await req.text();

  let event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    console.error("Webhook signature verification failed:", err.message);
    return new Response(`Webhook Error: ${err.message}`, { status: 400 });
  }

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const supabaseAdmin =
    serviceRoleKey && process.env.NEXT_PUBLIC_SUPABASE_URL
      ? createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, serviceRoleKey, {
          auth: { persistSession: false },
        })
      : null;

  try {
    if (
      event.type === "checkout.session.completed" ||
      event.type === "checkout.session.async_payment_succeeded"
    ) {
      const session = event.data.object;
      const orderNumber =
        session.metadata?.order_number || session.client_reference_id || "";

      if (supabaseAdmin && orderNumber && session.payment_status === "paid") {
        // Only mark paid + notify if currently still pending (idempotent across retries)
        const { data: existing } = await supabaseAdmin
          .from("orders")
          .select("id, payment_status")
          .eq("order_number", orderNumber)
          .maybeSingle();

        if (existing && existing.payment_status !== "paid") {
          const { data: updatedOrder } = await supabaseAdmin
            .from("orders")
            .update({
              payment_status: "paid",
              status: "confirmed",
              stripe_session_id: session.id,
            })
            .eq("id", existing.id)
            .select("*, order_items(*)")
            .maybeSingle();

          if (updatedOrder) {
            await sendOrderConfirmationEmails(
              updatedOrder,
              null,
              session.metadata?.store_origin || ""
            );
          }
        }
      }
    } else if (event.type === "checkout.session.expired") {
      const session = event.data.object;
      const orderNumber =
        session.metadata?.order_number || session.client_reference_id || "";

      if (supabaseAdmin && orderNumber) {
        await supabaseAdmin
          .from("orders")
          .update({ status: "cancelled", payment_status: "failed" })
          .eq("order_number", orderNumber)
          .eq("payment_status", "pending");
      }
    } else if (event.type === "charge.refunded") {
      const charge = event.data.object;
      const paymentIntentId = charge.payment_intent;
      if (supabaseAdmin && paymentIntentId) {
        const sessions = await stripe.checkout.sessions.list({
          payment_intent: String(paymentIntentId),
          limit: 1,
        });
        const matchedSession = sessions?.data?.[0];
        if (matchedSession?.id) {
          await supabaseAdmin
            .from("orders")
            .update({ payment_status: "refunded" })
            .eq("stripe_session_id", matchedSession.id);
        }
      }
    }
  } catch (err) {
    console.error("Stripe webhook processing error:", err);
    return new Response("Webhook handler error", { status: 500 });
  }

  return new Response(JSON.stringify({ received: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
