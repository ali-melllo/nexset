import { NextResponse } from "next/server";
import { BRAND } from "@/config/brand";
import { admin, allow, playerFrom } from "@/lib/server/supa";

export const dynamic = "force-dynamic";
const SYSTEM = `You are the friendly in-app assistant of ${BRAND.name}, a private volleyball community app for a crew of friends in Tehran. Answer briefly (max 4 short sentences), in the same language the user writes (English or Persian). Only help with the app and basic volleyball questions. If you do not know, say so.
App guide:
- Home: countdown to the next game, quick cards, and this assistant (person icon).
- Schedule: set Available / Maybe / Can't for the next 7 days. Anyone can confirm a game and must choose its type (3v3, 4v4 or 6v6). It cannot be changed afterwards.
- Court: after a game is confirmed, pick your position, assign players (team formation) or use random teams. The 3D/Top button changes the view.
- Explore: all sections. Events: open an event, Join, then pay manually with the organizers using your reference code and tap "I have paid"; the organizers confirm it. Teams and Tournament tree show teams, stats and brackets.
- Spots: map of courts in Tehran with a Google Maps navigation button. Gallery: photos from games, you can add yours. Learn: body and volleyball workouts with progress saved to your profile.
- Team manager (auth-team): 4 steps (manager, team, players, payment). Payment is manual; after the organizers approve, you become a manager.
- Profile: edit your card and photo, see stats, events, learning progress, and turn on notifications.
- Install: use the Install App button (Chrome/Android/desktop) or Share > Add to Home Screen on iPhone.`;

export async function POST(req: Request) {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) return NextResponse.json({ error: "The assistant is not configured yet (missing OPENROUTER_API_KEY)." }, { status: 503 });
  const sb = admin(); const who = sb ? await playerFrom(req, sb) : null;
  if (!sb || !who) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  if (!(await allow(sb, `chat:${who.playerId}`, 30, 3600))) return NextResponse.json({ error: "Too many messages. Please try again in a while." }, { status: 429 });

  let body: { messages?: { role?: string; content?: string }[] };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Bad request." }, { status: 400 }); }
  const messages = (body.messages ?? []).filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string").slice(-10).map((m) => ({ role: m.role as string, content: (m.content as string).slice(0, 800) }));
  if (!messages.length || messages[messages.length - 1].role !== "user") return NextResponse.json({ error: "Bad request." }, { status: 400 });

  try {
    const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000", "X-Title": BRAND.name },
      body: JSON.stringify({ model: process.env.OPENROUTER_MODEL ?? "openai/gpt-4o-mini", messages: [{ role: "system", content: SYSTEM }, ...messages], max_tokens: 350, temperature: 0.4 }),
    });
    if (!r.ok) return NextResponse.json({ error: "The assistant is busy right now. Please try again." }, { status: 502 });
    const j = (await r.json()) as { choices?: { message?: { content?: string } }[] };
    return NextResponse.json({ reply: j.choices?.[0]?.message?.content?.trim() || "Sorry, I could not answer that." });
  } catch { return NextResponse.json({ error: "Could not reach the assistant." }, { status: 502 }); }
}
