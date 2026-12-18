import { NextResponse } from "next/server";
import { emailOf } from "@/lib/authEmail";
import { admin, allow, audit, clientIp } from "@/lib/server/supa";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const no = () => NextResponse.json({ error: "Wrong username or password." }, { status: 401 });

// One-time migration of accounts made before Supabase Auth: the old password is verified on the server,
// a Supabase Auth user is created, and it is linked to the existing player so all data is kept.
export async function POST(req: Request) {
  const sb = admin(); if (!sb) return NextResponse.json({ error: "The server is not configured." }, { status: 503 });
  let b: { username?: string; password?: string }; try { b = await req.json(); } catch { return no(); }
  const u = (b.username ?? "").trim().toLowerCase(), pw = b.password ?? "";
  if (!/^[a-z0-9_]{3,20}$/.test(u) || pw.length < 6 || pw.length > 72) return no();
  if (!(await allow(sb, `claim:${clientIp(req)}:${u}`, 8, 900))) return NextResponse.json({ error: "Too many attempts. Try again in a few minutes." }, { status: 429 });
  const { data: pid } = await sb.rpc("legacy_login_check", { p_username: u, p_password: pw });
  if (typeof pid !== "string") return no();
  const { data: p } = await sb.from("players").select("id,user_id").eq("id", pid).maybeSingle();
  if (!p || (p as { user_id: string | null }).user_id) return no();
  const { data: created, error } = await sb.auth.admin.createUser({ email: emailOf(u), password: pw, email_confirm: true, user_metadata: { username: u } });
  if (error || !created.user) return NextResponse.json({ error: "Your account needs a longer password. Ask an admin to reset it." }, { status: 400 });
  await sb.from("players").update({ user_id: created.user.id, username: u }).eq("id", pid);
  await sb.from("accounts").delete().eq("username", u);
  await audit(sb, "auth.claim", "player", pid);
  return NextResponse.json({ ok: true });
}
