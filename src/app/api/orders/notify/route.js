import { Resend } from "resend";
import { getPublicAccountUrl } from "@/app/utils/storeConfig";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

function formatCurrency(val) {
  const n = Number(val || 0);
  return `$${n.toFixed(2)}`;
}

export async function POST(req) {
  try {
    const body = await req.json();
    const { order, items = [] } = body || {};

    if (!order || !order.order_number || !order.customer_email) {
      return new Response(
        JSON.stringify({ error: "Missing order payload" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    if (!resend) {
      return new Response(
        JSON.stringify({ skipped: true, reason: "RESEND_API_KEY not configured" }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    const linesText = items
      .map(
        (it) =>
          `- ${it.product_name} (${it.selected_size || "Standard"}) × ${it.quantity} — ${formatCurrency(
            it.line_total
          )}`
      )
      .join("\n");

    const shippingSummary = [
      order.customer_name,
      order.shipping_address,
      `${order.shipping_city}${order.shipping_state ? `, ${order.shipping_state}` : ""} ${
        order.shipping_postal_code || ""
      }`,
      order.shipping_country,
      `Phone: ${order.customer_phone}`,
    ]
      .filter(Boolean)
      .join("\n");

    const results = await Promise.allSettled([
      // Customer confirmation email
      resend.emails.send({
        from: "Gearters Sports <info@gearterssports.com>",
        to: order.customer_email,
        subject: `Order Confirmed: ${order.order_number} | Gearters Sports`,
        text: [
          `Hi ${order.customer_name || "Athlete"},`,
          "",
          `Thank you for your order with Gearters Sports! Your order ${order.order_number} has been received.`,
          "",
          "Order Items:",
          linesText,
          "",
          `Total: ${formatCurrency(order.total_amount)} USD`,
          `Payment Method: ${order.payment_method}`,
          "",
          "Shipping To:",
          shippingSummary,
          "",
          "You can track your order status anytime in your Gearters Account Dashboard:",
          getPublicAccountUrl(),
          "",
          "Need assistance? Reply to this email or message us on WhatsApp: +92 327 9988069",
        ].join("\n"),
      }),

      // Admin notification email
      resend.emails.send({
        from: "Gearters Shop <info@gearterssports.com>",
        to: "sportsgearters@gmail.com",
        subject: `New Shop Order ${order.order_number} (${formatCurrency(order.total_amount)})`,
        text: [
          `New order received on Gearters Shop!`,
          "",
          `Order Number: ${order.order_number}`,
          `Customer: ${order.customer_name} (${order.customer_email})`,
          `Phone: ${order.customer_phone}`,
          `Payment Method: ${order.payment_method}`,
          `Total: ${formatCurrency(order.total_amount)} USD`,
          "",
          "Items:",
          linesText,
          "",
          "Shipping Details:",
          shippingSummary,
          order.order_notes ? `\nOrder Notes:\n${order.order_notes}` : "",
        ].join("\n"),
      }),
    ]);

    return new Response(
      JSON.stringify({ success: true, sent: results.length }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Order notification error:", err);
    return new Response(
      JSON.stringify({ error: err.message || "Notification error" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
