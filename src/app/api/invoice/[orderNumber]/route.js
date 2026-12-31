import { createClient } from "@supabase/supabase-js";

export async function GET(req, { params }) {
  try {
    const { orderNumber } = await params;
    const { searchParams } = new URL(req.url);
    const token = (searchParams.get("token") || "").trim();

    if (!orderNumber || !token) {
      return new Response(
        JSON.stringify({ error: "Invalid or incomplete invoice link." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    if (!serviceRoleKey) {
      return new Response(
        JSON.stringify({ error: "Server configuration missing." }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      serviceRoleKey,
      { auth: { persistSession: false } }
    );

    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .select(
        "id, order_number, order_type, customer_email, customer_name, customer_phone, shipping_address, shipping_city, shipping_state, shipping_postal_code, shipping_country, order_notes, attachments, subtotal, shipping_fee, total_amount, currency, payment_status, status, created_at, order_items(*)"
      )
      .eq("order_number", orderNumber)
      .eq("invoice_token", token)
      .maybeSingle();

    if (error || !order) {
      return new Response(
        JSON.stringify({ error: "Invoice not found or access token expired." }),
        { status: 404, headers: { "Content-Type": "application/json" } }
      );
    }

    return new Response(JSON.stringify({ order }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Invoice lookup error:", err);
    return new Response(
      JSON.stringify({ error: err.message || "Could not load invoice." }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
