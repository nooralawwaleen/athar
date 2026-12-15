// Ko-fi -> ATHAR house tier auto-activation (prepared 2026-12-15, NOT live
// until deployed + owner sets Ko-fi webhook URL/token; see README-kofi.md).
// Ko-fi POSTs application/x-www-form-urlencoded with field `data` = JSON
// containing verification_token, type, amount, currency, message,
// message_id, kofi_transaction_id, shop_items[] (Shop Order).
// Buyer must write in the Ko-fi message:  ATHAR @username TIER1
// (TIER1=$1, TIER2=$2, TIER3=$3, TIER4=$5 legendary). Amount must cover price.
const PRICES: Record<number, number> = { 1: 1, 2: 2, 3: 3, 4: 5 };

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status, headers: { "Content-Type": "application/json" },
  });
}
function timingSafeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
export function parseAtharCode(text: string) {
  const m = String(text || "").match(
    /ATHAR\s+@?([a-z0-9._]{1,30})\s+TIER\s*([1-4])/i);
  return m ? { username: m[1].toLowerCase(), tier: Number(m[2]) } : null;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json(405, { error: "method" });
  const expected = Deno.env.get("KOFI_VERIFICATION_TOKEN") || "";
  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!expected || !supabaseUrl || !serviceKey) {
    return json(503, { error: "not_configured" });
  }
  let payload: Record<string, unknown>;
  try {
    const form = await req.formData();
    payload = JSON.parse(String(form.get("data") || "{}"));
  } catch { return json(400, { error: "bad_payload" }); }

  if (!timingSafeEqual(String(payload.verification_token || ""), expected)) {
    return json(401, { error: "bad_token" });
  }
  // Only real payments; ignore other types gracefully (200 so Ko-fi stops).
  if (!["Donation", "Shop Order", "Subscription"].includes(String(payload.type))) {
    return json(200, { ok: true, ignored: payload.type });
  }
  const shopText = Array.isArray(payload.shop_items)
    ? payload.shop_items.map((i: Record<string, unknown>) =>
        `${i.direct_link_code || ""}`).join(" ") : "";
  const code = parseAtharCode(`${payload.message || ""} ${shopText}`);
  if (!code) return json(200, { ok: true, ignored: "no_athar_code" });

  const amount = Number(payload.amount || 0);
  if (String(payload.currency || "USD").toUpperCase() !== "USD" ||
      amount < PRICES[code.tier]) {
    return json(200, { ok: true, ignored: "amount_below_tier_price" });
  }
  const messageId = String(payload.message_id ||
    payload.kofi_transaction_id || "");
  if (!messageId) return json(400, { error: "no_message_id" });

  // Idempotent activation in DB: records payment once, raises tier only.
  const res = await fetch(`${supabaseUrl}/rest/v1/rpc/kofi_activate_house_tier`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
    },
    body: JSON.stringify({
      p_message_id: messageId,
      p_username: code.username,
      p_tier: code.tier,
      p_amount: amount,
      p_currency: "USD",
      p_type: String(payload.type),
    }),
  });
  const result = await res.json().catch(() => null);
  if (!res.ok) return json(502, { error: "db_failed" });
  return json(200, { ok: true, result });
});
