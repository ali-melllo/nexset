import { NextResponse } from "next/server";
import { admin, allow, playerFrom } from "@/lib/server/supa";

// Speech to text through OpenRouter, with the same key as the chat. Needs a model that accepts audio.
export async function POST(req: Request) {
  const key = process.env.OPENROUTER_API_KEY, sb = admin();
  if (!key || !sb) return NextResponse.json({ error: "Voice input is not set up." }, { status: 503 });
  const who = await playerFrom(req, sb);
  if (!who) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  if (!(await allow(sb, `voice:${who.playerId}`, 30, 3600))) return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  const { audio } = (await req.json().catch(() => ({}))) as { audio?: string };
  if (!audio || audio.length > 2_000_000) return NextResponse.json({ error: "Recording is empty or too long." }, { status: 400 });
  // Models get retired or blocked by region, so try the next one and keep the real reason.
  const models = [process.env.OPENROUTER_AUDIO_MODEL, "google/gemini-3.5-flash-lite", "google/gemini-2.5-flash", "openai/gpt-4o-audio-preview"].filter(Boolean) as string[];
  let reason = "no response";
  for (const model of models) {
    const r = await fetch("https://openrouter.ai/api/v1/chat/completions", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model, max_tokens: 300, messages: [{ role: "user", content: [{ type: "text", text: "Transcribe this recording in the language spoken. Reply with the words only. If there is no speech, reply with nothing." }, { type: "input_audio", input_audio: { data: audio, format: "wav" } }] }] }) }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as { choices?: { message?: { content?: string } }[]; error?: { message?: string } } | null;
    if (r?.ok && j?.choices) return NextResponse.json({ text: j.choices[0]?.message?.content?.trim() ?? "" });
    reason = `${r?.status ?? "network"}: ${j?.error?.message ?? "request failed"}`;
    console.error("transcribe failed", model, reason);
    if (r?.status === 401 || r?.status === 402) break;
  }
  return NextResponse.json({ error: `Voice input failed (${reason.slice(0, 200)})` }, { status: 502 });
}
