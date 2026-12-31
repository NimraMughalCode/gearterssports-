import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";
import { resolveOrCreateCustomerServer } from "@/app/utils/customerAccountServer";
import {
  buildInvoicePayUrl,
  sendCustomInvoiceEmail,
} from "@/app/utils/orderEmails";

function generateOrderNumber() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `GS-${y}${m}${d}-${rand}`;
}

async function verifyAdminRequest(req, supabaseAdmin) {
  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!token) return null;

  const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(
    token
  );
  if (userErr || !userData?.user?.id) return null;

  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("id, role")
    .eq("id", userData.user.id)
    .maybeSingle();

  if (profile?.role !== "admin") return null;
  return userData.user;
}

function getRequestOrigin(req) {
  return (
    req.headers.get("origin") ||
    `${req.headers.get("x-forwarded-proto") || "https"}://${
      req.headers.get("host") || ""
    }`
  );
}

export async function POST(req) {
  try {
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    if (!serviceRoleKey) {
      return new Response(
        JSON.stringify({
          error:
            "SUPABASE_SERVICE_ROLE_KEY is missing in environment variables.",
        }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      serviceRoleKey,
      { auth: { persistSession: false } }
    );

    const adminUser = await verifyAdminRequest(req, supabaseAdmin);
    if (!adminUser) {
      return new Response(JSON.stringify({ error: "Unauthorized admin access." }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const {
      customerEmail = "",
      customerName = "",
      customerPhone = "",
      shippingAddress = "",
      shippingCity = "",
      shippingState = "",
      shippingPostalCode = "",
      shippingCountry = "",
      orderNotes = "",
      shippingFee = 0,
      attachments = [],
      items = [],
      sendEmail = true,
    } = body || {};

    const cleanEmail = String(customerEmail || "").trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return new Response(
        JSON.stringify({ error: "Please enter a valid customer email address." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    if (!Array.isArray(items) || items.length === 0) {
      return new Response(
        JSON.stringify({ error: "Add at least one line item." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    let subtotal = 0;
    const cleanItems = [];

    for (const rawItem of items) {
      const name = String(rawItem.product_name || rawItem.name || "").trim();
      const qty = Math.max(1, parseInt(rawItem.quantity, 10) || 1);
      const unitPrice = Number(rawItem.unit_price);

      if (!name) {
        return new Response(
          JSON.stringify({ error: "Every line item must have a title." }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }
      if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
        return new Response(
          JSON.stringify({
            error: `Line item "${name}" must have a price greater than $0.`,
          }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      const lineTotal = Number((unitPrice * qty).toFixed(2));
      subtotal += lineTotal;

      cleanItems.push({
        product_id:
          typeof rawItem.product_id === "number" ? rawItem.product_id : null,
        product_name: name,
        product_slug: "",
        article_no: String(rawItem.article_no || "CUSTOM").trim(),
        img_src: String(rawItem.img_src || "").trim(),
        selected_size: String(rawItem.selected_size || "Custom Spec").trim(),
        quantity: qty,
        unit_price: Number(unitPrice.toFixed(2)),
        line_total: lineTotal,
      });
    }

    const cleanShippingFee = Math.max(0, Number(shippingFee || 0) || 0);
    const cleanSubtotal = Number(subtotal.toFixed(2));
    const cleanTotal = Number((cleanSubtotal + cleanShippingFee).toFixed(2));

    const resolvedUserId = await resolveOrCreateCustomerServer(supabaseAdmin, {
      email: cleanEmail,
      fullName: customerName,
      phone: customerPhone,
      shipping: {
        address: shippingAddress,
        city: shippingCity,
        state: shippingState,
        postalCode: shippingPostalCode,
        country: shippingCountry,
      },
    });

    const orderNumber = generateOrderNumber();
    const invoiceToken = crypto.randomUUID();
    const cleanAttachments = Array.isArray(attachments)
      ? attachments.map((u) => String(u || "").trim()).filter(Boolean)
      : [];

    const { data: orderRow, error: orderErr } = await supabaseAdmin
      .from("orders")
      .insert([
        {
          order_number: orderNumber,
          user_id: resolvedUserId,
          order_type: "custom_invoice",
          invoice_token: invoiceToken,
          attachments: cleanAttachments,
          customer_email: cleanEmail,
          customer_name: String(customerName || "").trim(),
          customer_phone: String(customerPhone || "").trim(),
          shipping_address: String(shippingAddress || "").trim(),
          shipping_city: String(shippingCity || "").trim(),
          shipping_state: String(shippingState || "").trim(),
          shipping_postal_code: String(shippingPostalCode || "").trim(),
          shipping_country: String(shippingCountry || "").trim(),
          order_notes: String(orderNotes || "").trim(),
          subtotal: cleanSubtotal,
          shipping_fee: Number(cleanShippingFee.toFixed(2)),
          total_amount: cleanTotal,
          currency: "USD",
          payment_method: "stripe",
          payment_status: "pending",
          status: "pending",
        },
      ])
      .select("*")
      .single();

    if (orderErr) {
      if (orderErr.code === "42703") {
        return new Response(
          JSON.stringify({
            error:
              "Please run supabase_custom_invoices_setup.sql in Supabase SQL Editor first.",
          }),
          { status: 500, headers: { "Content-Type": "application/json" } }
        );
      }
      throw new Error("Failed to save invoice: " + orderErr.message);
    }

    const { data: insertedItems, error: itemsErr } = await supabaseAdmin
      .from("order_items")
      .insert(cleanItems.map((it) => ({ ...it, order_id: orderRow.id })))
      .select("*");

    if (itemsErr) {
      throw new Error("Invoice created, but failed to save line items: " + itemsErr.message);
    }

    const origin = getRequestOrigin(req);
    const payUrl = buildInvoicePayUrl(orderRow, origin);

    let emailResult = { skipped: true };
    if (sendEmail) {
      emailResult = await sendCustomInvoiceEmail(
        orderRow,
        insertedItems || cleanItems,
        origin
      ).catch((e) => ({ error: e.message }));
    }

    return new Response(
      JSON.stringify({
        success: true,
        order: orderRow,
        items: insertedItems || cleanItems,
        payUrl,
        emailResult,
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Admin custom invoice creation error:", err);
    return new Response(
      JSON.stringify({ error: err.message || "Failed to create invoice" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}

// Resend an existing unpaid custom invoice email cleanly
export async function PUT(req) {
  try {
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    if (!serviceRoleKey) {
      return new Response(
        JSON.stringify({ error: "SUPABASE_SERVICE_ROLE_KEY not configured." }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      serviceRoleKey,
      { auth: { persistSession: false } }
    );

    const adminUser = await verifyAdminRequest(req, supabaseAdmin);
    if (!adminUser) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    const { orderId } = await req.json();
    if (!orderId) {
      return new Response(JSON.stringify({ error: "Missing orderId" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .select("*, order_items(*)")
      .eq("id", orderId)
      .maybeSingle();

    if (error || !order) {
      return new Response(JSON.stringify({ error: "Order not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    const origin = getRequestOrigin(req);
    const emailResult = await sendCustomInvoiceEmail(
      order,
      order.order_items || [],
      origin
    );
    const payUrl = buildInvoicePayUrl(order, origin);

    return new Response(JSON.stringify({ success: true, payUrl, emailResult }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message || "Failed to resend invoice" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
