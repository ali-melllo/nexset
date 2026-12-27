import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import webpush from "web-push";
import { allow, playerFrom } from "@/lib/server/supa";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
interface Sub { endpoint: string; player_id: string | null; p256dh: string; auth: string }
interface Body { kind?: string; game?: string; player?: string; title?: string; body?: string; url?: string }

// POST { kind: "game_created", game: <id> }  -> sent by the app when someone creates a game.
// POST { kind: "custom", title, body, url } with header x-push-secret -> your own announcements (curl, Postman, a cron job).
export async function POST(req: Request) {
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!pub || !priv || !url || !key) return NextResponse.json({ error: "Push is not configured (VAPID keys or SUPABASE_SERVICE_ROLE_KEY missing)." }, { status: 503 });
  let b: Body; try { b = (await req.json()) as Body; } catch { return NextResponse.json({ error: "Bad request" }, { status: 400 }); }

  const sb = createClient(url, key, { auth: { persistSession: false } });
  let payload: { title: string; body: string; url: string }; let exclude: string | null = null; let only: string | null = null;
  if (b.kind === "game_created") {
    const who = await playerFrom(req, sb); if (!who) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
    if (!(await allow(sb, `notify:${who.playerId}`, 10, 3600))) return NextResponse.json({ error: "Too many requests." }, { status: 429 });
    const { data: g } = await sb.from("game_cards").select("id,format,created_by,spot_name,starts_at,status").eq("id", b.game ?? "").maybeSingle();
    const game = g as { id: string; format: string; created_by: string; spot_name: string; starts_at: string; status: string } | null;
    if (!game || game.status !== "open" || game.created_by !== who.playerId) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
    payload = { title: "New game 🏐", body: `${who.name.slice(0, 30)} created a ${game.format} at ${game.spot_name.slice(0, 40)}. Join in!`, url: `/games/${game.id}` }; exclude = who.playerId;
  } else if (b.kind === "invite") {
    const who = await playerFrom(req, sb); if (!who) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
    if (!(await allow(sb, `invite:${who.playerId}`, 30, 3600))) return NextResponse.json({ error: "Too many requests." }, { status: 429 });
    const { data: g } = await sb.from("spot_games").select("id").eq("id", b.game ?? "").eq("created_by", who.playerId).maybeSingle();
    if (!g || !b.player) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
    const { data: n } = await sb.from("notifications").select("id").eq("player_id", b.player).eq("url", `/games/${b.game}`).maybeSingle();
    if (!n) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
    payload = { title: "Court invite 🏐", body: `${who.name.slice(0, 30)} invited you to play.`, url: `/games/${b.game}` }; only = b.player;
  } else if (b.kind === "custom" && process.env.PUSH_SECRET && req.headers.get("x-push-secret") === process.env.PUSH_SECRET && b.title) {
    payload = { title: b.title.slice(0, 80), body: (b.body ?? "").slice(0, 200), url: b.url?.startsWith("/") ? b.url : "/" };
  } else return NextResponse.json({ error: "Not allowed" }, { status: 403 });

  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "mailto:admin@example.com", pub, priv);
  const { data, error } = await sb.from("push_subscriptions").select("*");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const subs = ((data ?? []) as Sub[]).filter((s) => (!exclude || s.player_id !== exclude) && (!only || s.player_id === only));
  let sent = 0;
  await Promise.all(subs.map(async (s) => {
    try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload)); sent++; }
    catch (e) { const code = (e as { statusCode?: number }).statusCode; if (code === 404 || code === 410) await sb.from("push_subscriptions").delete().eq("endpoint", s.endpoint); }
  }));
  return NextResponse.json({ sent });
}
