import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

function generateOrderNumber() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `GS-${y}${m}${d}-${rand}`;
}

/**
 * Looks up an existing customer by email in public.profiles / auth.users,
 * or creates a verified passwordless customer account automatically on first checkout.
 */
async function resolveOrCreateCustomer(supabaseAdmin, { email, fullName, phone, shipping }) {
  const cleanEmail = email.trim().toLowerCase();

  // 1. Fast path: check public.profiles by normalized email
  const { data: existingProfile } = await supabaseAdmin
    .from("profiles")
    .select("id, full_name, phone, default_address")
    .ilike("email", cleanEmail)
    .limit(1)
    .maybeSingle();

  let userId = existingProfile?.id || null;

  // 2. If no profile yet, try creating the user silently in Supabase Auth
  if (!userId) {
    const { data: created, error: createErr } =
      await supabaseAdmin.auth.admin.createUser({
        email: cleanEmail,
        email_confirm: true,
        user_metadata: {
          full_name: fullName.trim(),
        },
      });

    if (created?.user?.id) {
      userId = created.user.id;
    } else if (createErr) {
      // Fallback: user may exist in auth.users without a profile row yet
      const { data: listData } = await supabaseAdmin.auth.admin.listUsers({
        page: 1,
        perPage: 1000,
      });
      const matchedUser = (listData?.users || []).find(
        (u) => (u.email || "").trim().toLowerCase() === cleanEmail
      );
      if (matchedUser?.id) {
        userId = matchedUser.id;
        // Backfill missing profile row safely
        await supabaseAdmin
          .from("profiles")
          .upsert(
            {
              id: userId,
              email: cleanEmail,
              full_name: fullName.trim(),
              phone: phone.trim(),
              role: "customer",
            },
            { onConflict: "id" }
          );
      } else {
        throw new Error(createErr.message || "Could not create customer account.");
      }
    }
  }

  // 3. Save/refresh contact & shipping address only when the user doesn't have one saved yet
  // (or update missing profile fields safely without leaking prior info back to guest browser)
  const profilePatch = {};
  if (!existingProfile?.full_name && fullName.trim()) {
    profilePatch.full_name = fullName.trim();
  }
  if (!existingProfile?.phone && phone.trim()) {
    profilePatch.phone = phone.trim();
  }
  if (
    !existingProfile?.default_address ||
    Object.keys(existingProfile.default_address || {}).length === 0
  ) {
    profilePatch.default_address = {
      address: shipping.address.trim(),
      city: shipping.city.trim(),
      state: (shipping.state || "").trim(),
      postalCode: (shipping.postalCode || "").trim(),
      country: shipping.country.trim(),
    };
  }

  if (Object.keys(profilePatch).length > 0) {
    profilePatch.updated_at = new Date().toISOString();
    await supabaseAdmin
      .from("profiles")
      .update(profilePatch)
      .eq("id", userId)
      .then(() => {})
      .catch(() => {});
  }

  return userId;
}

export async function POST(req) {
  try {
    const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (!secretKey) {
      return new Response(
        JSON.stringify({
          error:
            "Stripe is not configured yet. Please add STRIPE_SECRET_KEY to environment variables.",
        }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    if (!serviceRoleKey) {
      return new Response(
        JSON.stringify({
          error:
            "SUPABASE_SERVICE_ROLE_KEY is missing. Please add it to environment variables for guest checkout.",
        }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const body = await req.json();
    const { items = [], customerEmail = "", shipping = {} } = body || {};

    const cleanEmail = String(customerEmail || "").trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return new Response(
        JSON.stringify({ error: "Please enter a valid email address." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    if (
      !shipping?.fullName?.trim() ||
      !shipping?.phone?.trim() ||
      !shipping?.address?.trim() ||
      !shipping?.city?.trim() ||
      !shipping?.country?.trim()
    ) {
      return new Response(
        JSON.stringify({ error: "Please fill in all required shipping details." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    if (!Array.isArray(items) || items.length === 0) {
      return new Response(
        JSON.stringify({ error: "Your bag is empty." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      serviceRoleKey,
      { auth: { persistSession: false } }
    );

    // 1. Fetch authoritative prices from Supabase catalog
    const productIds = items
      .map((it) => it.id)
      .filter((id) => id !== undefined && id !== null);

    const { data: dbProducts, error: dbErr } = await supabaseAdmin
      .from("products")
      .select("id, name, slug, article_no, price, is_purchasable, img_src")
      .in("id", productIds);

    if (dbErr) {
      return new Response(
        JSON.stringify({
          error: "Failed to verify product prices: " + dbErr.message,
        }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const productMap = new Map((dbProducts || []).map((p) => [String(p.id), p]));
    const lineItems = [];
    const orderItemRows = [];
    let calculatedSubtotal = 0;

    for (const item of items) {
      const dbProd = productMap.get(String(item.id));
      const authoritativePrice = Number(dbProd?.price);

      if (
        !dbProd ||
        dbProd.is_purchasable === false ||
        !Number.isFinite(authoritativePrice) ||
        authoritativePrice <= 0
      ) {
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

      const lineTotal = Number((authoritativePrice * qty).toFixed(2));
      calculatedSubtotal += lineTotal;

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

      orderItemRows.push({
        product_id: typeof dbProd.id === "number" ? dbProd.id : null,
        product_name: dbProd.name || item.name,
        product_slug: dbProd.slug ? String(dbProd.slug) : String(item.slug || ""),
        article_no: dbProd.article_no || item.article_no || "",
        img_src: imageUrl,
        selected_size: item.size || "Standard",
        quantity: qty,
        unit_price: Number(authoritativePrice.toFixed(2)),
        line_total: lineTotal,
      });
    }

    // 2. Find or silently create customer account for this email (zero OTP needed at checkout!)
    const resolvedUserId = await resolveOrCreateCustomer(supabaseAdmin, {
      email: cleanEmail,
      fullName: shipping.fullName,
      phone: shipping.phone,
      shipping,
    });

    const reqOrigin =
      req.headers.get("origin") ||
      `${req.headers.get("x-forwarded-proto") || "http"}://${
        req.headers.get("host") || "localhost:3000"
      }`;

    const orderNumber = generateOrderNumber();
    const stripe = new Stripe(secretKey);

    // 3. Create Stripe Checkout Session
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: cleanEmail,
      line_items: lineItems,
      client_reference_id: orderNumber,
      metadata: {
        order_number: orderNumber,
        user_id: resolvedUserId,
        store_origin: reqOrigin,
      },
      success_url: `${reqOrigin}/checkout/success?session_id={CHECKOUT_SESSION_ID}&order=${encodeURIComponent(
        orderNumber
      )}`,
      cancel_url: `${reqOrigin}/checkout?cancelled=1&order=${encodeURIComponent(
        orderNumber
      )}`,
    });

    // 4. Persist pending order + items in Supabase server-side
    const cleanTotal = Number(calculatedSubtotal.toFixed(2));
    const { data: orderRow, error: orderInsertErr } = await supabaseAdmin
      .from("orders")
      .insert([
        {
          order_number: orderNumber,
          user_id: resolvedUserId,
          customer_email: cleanEmail,
          customer_name: shipping.fullName.trim(),
          customer_phone: shipping.phone.trim(),
          shipping_address: shipping.address.trim(),
          shipping_city: shipping.city.trim(),
          shipping_state: (shipping.state || "").trim(),
          shipping_postal_code: (shipping.postalCode || "").trim(),
          shipping_country: shipping.country.trim(),
          order_notes: (shipping.notes || "").trim(),
          subtotal: cleanTotal,
          shipping_fee: 0,
          total_amount: cleanTotal,
          currency: "USD",
          payment_method: "stripe",
          stripe_session_id: session.id,
          payment_status: "pending",
          status: "pending",
        },
      ])
      .select("id")
      .single();

    if (orderInsertErr) {
      throw new Error("Failed to save order: " + orderInsertErr.message);
    }

    const { error: itemsInsertErr } = await supabaseAdmin
      .from("order_items")
      .insert(orderItemRows.map((row) => ({ ...row, order_id: orderRow.id })));

    if (itemsInsertErr) {
      throw new Error("Order saved, but line items failed: " + itemsInsertErr.message);
    }

    return new Response(
      JSON.stringify({ sessionId: session.id, url: session.url, orderNumber }),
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
