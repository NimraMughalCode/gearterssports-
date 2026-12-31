import { Resend } from "resend";
import { getPublicAccountUrl, SHOP_URL, SHOWCASE_URL, USE_SHOP_SUBDOMAIN } from "./storeConfig.js";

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

export function buildInvoicePayUrl(order, originOverride = "") {
  let baseOrigin = USE_SHOP_SUBDOMAIN ? SHOP_URL : SHOWCASE_URL;
  if (
    originOverride &&
    typeof originOverride === "string" &&
    originOverride.startsWith("http")
  ) {
    baseOrigin = originOverride.replace(/\/+$/, "");
  }

  const orderNo = encodeURIComponent(order?.order_number || "");
  const token = encodeURIComponent(order?.invoice_token || "");
  return `${baseOrigin}/invoice/${orderNo}?token=${token}`;
}

export async function sendCustomInvoiceEmail(order, items = [], originOverride = "") {
  if (!resend || !order?.order_number || !order?.customer_email || !order?.invoice_token) {
    return { skipped: true };
  }

  const payUrl = buildInvoicePayUrl(order, originOverride);

  const itemsHtml = items
    .map(
      (it) => `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #EFE6D6;font-size:14px;color:#18181B;">
            <strong>${escapeHtml(it.product_name)}</strong><br/>
            <span style="font-size:12px;color:#6B5E4C;">Spec / Size: ${escapeHtml(
              it.selected_size || "Custom"
            )} &bull; Qty: ${Number(it.quantity || 1)} &times; ${formatCurrency(it.unit_price)}</span>
          </td>
          <td style="padding:10px 0;border-bottom:1px solid #EFE6D6;text-align:right;font-size:14px;font-weight:700;color:#18181B;">
            ${formatCurrency(it.line_total)}
          </td>
        </tr>
      `
    )
    .join("");

  const linesText = items
    .map(
      (it) =>
        `- ${it.product_name} (${it.selected_size || "Custom"}) × ${it.quantity} — ${formatCurrency(
          it.line_total
        )}`
    )
    .join("\n");

  const attachments = Array.isArray(order.attachments) ? order.attachments.filter(Boolean) : [];
  const attachmentsHtml =
    attachments.length > 0
      ? `<div style="margin:16px 0;padding:12px;background:#FAF7F2;border:1px solid #EFE6D6;border-radius:12px;">
           <strong style="font-size:12px;color:#18181B;display:block;margin-bottom:8px;">Reference / Mockup Images:</strong>
           ${attachments
             .slice(0, 4)
             .map(
               (url) =>
                 `<img src="${escapeHtml(
                   url
                 )}" alt="Custom spec" style="width:76px;height:76px;object-fit:cover;border-radius:8px;border:1px solid #E6D9C2;margin-right:8px;" />`
             )
             .join("")}
         </div>`
      : "";

  const html = `
    <div style="background:#FAF7F2;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;color:#18181B;">
      <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E6D9C2;border-radius:16px;padding:28px;">
        <p style="margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#C67D00;">
          Gearters Sports &bull; Custom Order Invoice
        </p>
        <h1 style="margin:0 0 12px;font-size:24px;color:#18181B;">
          Invoice ${escapeHtml(order.order_number)}
        </h1>
        <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#5E5241;">
          Hi ${escapeHtml(
            order.customer_name || "Valued Client"
          )}, your custom order invoice from Gearters Sports is ready. Review the specifications below and click to pay securely with Stripe.
        </p>

        <div style="margin:24px 0;text-align:center;">
          <a href="${escapeHtml(payUrl)}"
             style="display:inline-block;background:#18181B;color:#FFFFFF;text-decoration:none;font-size:13px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;padding:15px 30px;border-radius:999px;">
            Review &amp; Pay with Stripe
          </a>
        </div>

        <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
          ${itemsHtml}
          ${
            Number(order.shipping_fee || 0) > 0
              ? `<tr>
                   <td style="padding:10px 0 4px;font-size:13px;color:#5E5241;">Shipping</td>
                   <td style="padding:10px 0 4px;text-align:right;font-size:13px;color:#18181B;">${formatCurrency(
                     order.shipping_fee
                   )}</td>
                 </tr>`
              : ""
          }
          <tr>
            <td style="padding:14px 0 0;font-size:15px;font-weight:700;color:#18181B;">Amount Due (USD)</td>
            <td style="padding:14px 0 0;text-align:right;font-size:17px;font-weight:800;color:#C67D00;">
              ${formatCurrency(order.total_amount)}
            </td>
          </tr>
        </table>

        ${
          order.order_notes
            ? `<div style="margin:14px 0;padding:12px 14px;background:#FFFDF7;border:1px solid #E6D9C2;border-radius:12px;font-size:13px;line-height:1.5;color:#494540;">
                 <strong style="color:#18181B;display:block;margin-bottom:4px;">Order Notes &amp; Specifications:</strong>
                 ${escapeHtml(order.order_notes).replace(/\n/g, "<br/>")}
               </div>`
            : ""
        }

        ${attachmentsHtml}

        <p style="margin:18px 0 0;font-size:12px;color:#78716C;text-align:center;">
          Once paid, you can sign in anytime via Email OTP to track production &amp; shipping.
        </p>
      </div>
    </div>
  `;

  const response = await resend.emails.send({
    from: "Gearters Sports <info@gearterssports.com>",
    to: order.customer_email,
    subject: `Invoice ${order.order_number} (${formatCurrency(
      order.total_amount
    )}) — Ready for Payment | Gearters Sports`,
    html,
    text: [
      `Hi ${order.customer_name || "Valued Client"},`,
      "",
      `Your custom order invoice (${order.order_number}) from Gearters Sports is ready.`,
      "",
      "Line Items:",
      linesText,
      "",
      Number(order.shipping_fee || 0) > 0
        ? `Shipping: ${formatCurrency(order.shipping_fee)} USD`
        : "",
      `Total Due: ${formatCurrency(order.total_amount)} USD`,
      order.order_notes ? `\nNotes:\n${order.order_notes}` : "",
      "",
      "Review & Pay with Stripe:",
      payUrl,
    ]
      .filter(Boolean)
      .join("\n"),
  });

  return { success: true, payUrl, response };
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
