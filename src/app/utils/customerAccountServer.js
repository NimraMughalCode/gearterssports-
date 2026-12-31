/**
 * Server-side customer account lookup & silent creation helper.
 * Requires a Supabase Admin client initialized with SUPABASE_SERVICE_ROLE_KEY.
 */
export async function resolveOrCreateCustomerServer(
  supabaseAdmin,
  { email, fullName = "", phone = "", shipping = null }
) {
  const cleanEmail = String(email || "").trim().toLowerCase();

  // 1. Fast path: check public.profiles by normalized email
  const { data: existingProfile } = await supabaseAdmin
    .from("profiles")
    .select("id, full_name, phone, default_address")
    .ilike("email", cleanEmail)
    .limit(1)
    .maybeSingle();

  let userId = existingProfile?.id || null;

  // 2. If no profile yet, silently create verified passwordless account in Auth
  if (!userId) {
    const { data: created, error: createErr } =
      await supabaseAdmin.auth.admin.createUser({
        email: cleanEmail,
        email_confirm: true,
        user_metadata: {
          full_name: String(fullName || "").trim(),
        },
      });

    if (created?.user?.id) {
      userId = created.user.id;
    } else if (createErr) {
      const { data: listData } = await supabaseAdmin.auth.admin.listUsers({
        page: 1,
        perPage: 1000,
      });
      const matchedUser = (listData?.users || []).find(
        (u) => (u.email || "").trim().toLowerCase() === cleanEmail
      );
      if (matchedUser?.id) {
        userId = matchedUser.id;
        await supabaseAdmin.from("profiles").upsert(
          {
            id: userId,
            email: cleanEmail,
            full_name: String(fullName || "").trim(),
            phone: String(phone || "").trim(),
            role: "customer",
          },
          { onConflict: "id" }
        );
      } else {
        throw new Error(createErr.message || "Could not create customer account.");
      }
    }
  }

  // 3. Backfill missing profile fields cleanly without overwriting saved preferences
  const profilePatch = {};
  if (!existingProfile?.full_name && String(fullName || "").trim()) {
    profilePatch.full_name = String(fullName).trim();
  }
  if (!existingProfile?.phone && String(phone || "").trim()) {
    profilePatch.phone = String(phone).trim();
  }
  if (
    shipping?.address?.trim() &&
    shipping?.city?.trim() &&
    shipping?.country?.trim() &&
    (!existingProfile?.default_address ||
      Object.keys(existingProfile.default_address || {}).length === 0)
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
