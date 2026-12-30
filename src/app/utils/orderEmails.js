import { Resend } from "resend";
import { getPublicAccountUrl } from "./storeConfig.js";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

function formatCurrency(val) {
  return `$${Number(val || 0).toFixed(2)}`;
}

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildTrackOrderUrl(order, originOverride = "") {
  let baseAccountUrl = getPublicAccountUrl();
  if (
    originOverride &&
    typeof originOverride === "string" &&
    originOverride.startsWith("http") &&
    !originOverride.includes("localhost")
  ) {
    baseAccountUrl = `${originOverride.replace(/\/+$/, "")}/account`;
  }

  const params = new URLSearchParams();
  if (order?.order_number) params.set("order", order.order_number);
  if (order?.customer_email) params.set("email", order.customer_email);
  const qs = params.toString();
  return qs ? `${baseAccountUrl}?${qs}` : baseAccountUrl;
}

export async function sendOrderConfirmationEmails(order, itemsOverride = null, originOverride = "") {
  if (!resend || !order?.order_number || !order?.customer_email) {
    return { skipped: true };
  }

  const items = Array.isArray(itemsOverride)
    ? itemsOverride
    : Array.isArray(order.order_items)
    ? order.order_items
    : [];

  const trackUrl = buildTrackOrderUrl(order, originOverride);

  const linesText = items
    .map(
      (it) =>
        `- ${it.product_name} (${it.selected_size || "Standard"}) × ${it.quantity} — ${formatCurrency(
          it.line_total
        )}`
    )
    .join("\n");

  const itemsHtml = items
    .map(
      (it) => `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #EFE6D6;font-size:14px;color:#18181B;">
            <strong>${escapeHtml(it.product_name)}</strong><br/>
            <span style="font-size:12px;color:#6B5E4C;">Size: ${escapeHtml(
              it.selected_size || "Standard"
            )} &bull; Qty: ${Number(it.quantity || 1)}</span>
          </td>
          <td style="padding:10px 0;border-bottom:1px solid #EFE6D6;text-align:right;font-size:14px;font-weight:700;color:#18181B;">
            ${formatCurrency(it.line_total)}
          </td>
        </tr>
      `
    )
    .join("");

  const shippingSummary = [
    order.customer_name,
    order.shipping_address,
    `${order.shipping_city}${order.shipping_state ? `, ${order.shipping_state}` : ""} ${
      order.shipping_postal_code || ""
    }`.trim(),
    order.shipping_country,
    order.customer_phone ? `Phone: ${order.customer_phone}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const customerHtml = `
    <div style="background:#FAF7F2;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;color:#18181B;">
      <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E6D9C2;border-radius:16px;padding:28px;">
        <p style="margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#C67D00;">
          Gearters Sports Store
        </p>
        <h1 style="margin:0 0 12px;font-size:24px;color:#18181B;">
          Payment Confirmed &mdash; Order ${escapeHtml(order.order_number)}
        </h1>
        <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#5E5241;">
          Hi ${escapeHtml(
            order.customer_name || "Athlete"
          )}, thank you for your order! Your payment has been confirmed and your gear is being prepared for dispatch.
        </p>

        <div style="margin:24px 0;text-align:center;">
          <a href="${escapeHtml(trackUrl)}"
             style="display:inline-block;background:#18181B;color:#FFFFFF;text-decoration:none;font-size:13px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;padding:14px 28px;border-radius:999px;">
            Track Your Order
          </a>
        </div>
        <p style="margin:0 0 20px;font-size:12px;text-align:center;color:#78716C;">
          Sign in securely with a 6-digit email code to view live fulfillment &amp; courier tracking.
        </p>

        <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
          ${itemsHtml}
          <tr>
            <td style="padding:14px 0 0;font-size:15px;font-weight:700;color:#18181B;">Total Paid (USD)</td>
            <td style="padding:14px 0 0;text-align:right;font-size:16px;font-weight:800;color:#C67D00;">
              ${formatCurrency(order.total_amount)}
            </td>
          </tr>
        </table>

        <div style="background:#FAF7F2;border:1px solid #EFE6D6;border-radius:12px;padding:14px;font-size:13px;line-height:1.5;color:#5E5241;">
          <strong style="color:#18181B;display:block;margin-bottom:4px;">Shipping To:</strong>
          ${escapeHtml(shippingSummary).replace(/\n/g, "<br/>")}
        </div>
      </div>
    </div>
  `;

  const results = await Promise.allSettled([
    resend.emails.send({
      from: "Gearters Sports <info@gearterssports.com>",
      to: order.customer_email,
      subject: `Order Confirmed: ${order.order_number} | Gearters Sports`,
      html: customerHtml,
      text: [
        `Hi ${order.customer_name || "Athlete"},`,
        "",
        `Thank you for your order with Gearters Sports! Payment for order ${order.order_number} has been confirmed.`,
        "",
        "Order Items:",
        linesText,
        "",
        `Total Paid: ${formatCurrency(order.total_amount)} USD`,
        "",
        "Shipping To:",
        shippingSummary,
        "",
        `Track Your Order (sign in via Email OTP):`,
        trackUrl,
      ].join("\n"),
    }),
    resend.emails.send({
      from: "Gearters Shop <info@gearterssports.com>",
      to: "sportsgearters@gmail.com",
      subject: `Paid Order Confirmed: ${order.order_number} (${formatCurrency(
        order.total_amount
      )})`,
      text: [
        `Stripe payment confirmed for ${order.order_number}`,
        `Customer: ${order.customer_name} (${order.customer_email})`,
        `Phone: ${order.customer_phone}`,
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

  return { success: true, sent: results.length };
}
