import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { admin, allow, audit, playerFrom } from "@/lib/server/supa";
import { MAX_BYTES, MIME, publicUrl, putObject, sniff, storageMissing } from "@/lib/server/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const bad = (m: string, s = 400) => NextResponse.json({ error: m }, { status: s });

// multipart/form-data: file, kind ("avatar" | "gallery"), caption, game. The browser already shrinks the image to 100 KB or less.
export async function POST(req: Request) {
  const sb = admin(); if (!sb) return bad("Server is missing SUPABASE_SERVICE_ROLE_KEY.", 503);
  const miss = storageMissing(); if (miss.length) return bad(`File storage is not configured. Missing: ${miss.join(", ")}.`, 503);
  const who = await playerFrom(req, sb); if (!who) return bad("Please sign in again.", 401);
  if (!(await allow(sb, `upload:${who.playerId}`, 30, 3600))) return bad("Too many uploads. Try again later.", 429);
  let form: FormData; try { form = await req.formData(); } catch { return bad("Bad request."); }
  const file = form.get("file"), kind = String(form.get("kind") ?? "");
  if (kind !== "avatar" && kind !== "gallery" && kind !== "story") return bad("Unknown upload type.");
  if (!(file instanceof File)) return bad("No file received.");
  if (file.size < 1 || file.size > (kind === "story" ? 500 * 1024 : MAX_BYTES)) return bad(kind === "story" ? "Stories must be 500 KB or smaller." : "Images must be 100 KB or smaller.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniff(bytes); // checked before anything is stored
  if (!type) return bad("Only real JPEG, PNG or WebP images are allowed.");
  if (kind === "gallery") {
    const { count } = await sb.from("gallery_images").select("id", { count: "exact", head: true }).eq("player_id", who.playerId);
    if ((count ?? 0) >= 50) return bad("You reached the limit of 50 photos. Delete one first.", 409);
  }
  const key = `${kind}/${who.playerId}/${randomUUID()}.${MIME[type]}`;
  const fail = await putObject(key, bytes, type); if (fail) return bad(fail, 502);
  const url = publicUrl(key);
  if (kind === "avatar") {
    const { error } = await sb.from("players").update({ avatar_url: url }).eq("id", who.playerId);
    if (error) return bad("Could not save your photo.", 500);
  } else if (kind === "story") {
    const { error } = await sb.from("stories").insert({ url, player_id: who.playerId });
    if (error) return bad("Could not save your story.", 500);
  } else {
    const { error } = await sb.from("gallery_images").insert({ url, caption: String(form.get("caption") ?? "").trim().slice(0, 80), game: String(form.get("game") ?? "").trim().slice(0, 50), player_id: who.playerId });
    if (error) return bad("Could not save your photo.", 500);
  }
  await audit(sb, `upload.${kind}`, "player", who.playerId, { key });
  return NextResponse.json({ url });
}
