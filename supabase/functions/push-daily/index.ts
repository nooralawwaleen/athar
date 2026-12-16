// Daily ATHAR push: benefit of the day + village guest.
// Secrets required: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, PUSH_CRON_SECRET.
// Invoke daily by pg_cron/pg_net or any scheduler with header x-push-secret.
import webpush from "npm:web-push@3.6.7";
const url = Deno.env.get("SUPABASE_URL")!;
const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
webpush.setVapidDetails("mailto:bidounrasmal@gmail.com",
  Deno.env.get("VAPID_PUBLIC_KEY")!, Deno.env.get("VAPID_PRIVATE_KEY")!);
Deno.serve(async (req) => {
  if (req.headers.get("x-push-secret") !== Deno.env.get("PUSH_CRON_SECRET"))
    return new Response("unauthorized", { status: 401 });
  const r = await fetch(`${url}/rest/v1/push_subscriptions?select=*`, {
    headers: { apikey: service, Authorization: `Bearer ${service}` } });
  const subs = await r.json();
  let sent = 0, gone = 0;
  for (const s of subs) {
    const en = s.lang === "en";
    const payload = JSON.stringify({
      title: en ? "🌿 ATHAR — today" : "🌿 أَثَر — اليوم",
      body: en ? "Today's benefit and this week's village guest are waiting 🌙"
               : "فائدة اليوم وضيف القرية هذا الأسبوع بانتظارك 🌙",
      url: "https://athar-phi-lake.vercel.app/#/village" });
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload);
      sent++;
    } catch (e: any) {
      if (e?.statusCode === 404 || e?.statusCode === 410) {
        gone++;
        await fetch(`${url}/rest/v1/push_subscriptions?endpoint=eq.${encodeURIComponent(s.endpoint)}`,
          { method: "DELETE", headers: { apikey: service, Authorization: `Bearer ${service}` } });
      }
    }
  }
  return Response.json({ sent, gone, total: subs.length });
});
