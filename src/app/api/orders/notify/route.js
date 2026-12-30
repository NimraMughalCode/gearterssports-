import { sendOrderConfirmationEmails } from "@/app/utils/orderEmails";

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

    const origin =
      req.headers.get("origin") ||
      `${req.headers.get("x-forwarded-proto") || "https"}://${
        req.headers.get("host") || ""
      }`;

    const result = await sendOrderConfirmationEmails(order, items, origin);

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Order notification error:", err);
    return new Response(
      JSON.stringify({ error: err.message || "Notification error" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
