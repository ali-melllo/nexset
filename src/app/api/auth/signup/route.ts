import { NextResponse } from "next/server";
import { emailOf } from "@/lib/authEmail";
import { admin, allow, audit, clientIp } from "@/lib/server/supa";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const ROLES = ["Setter", "Outside Hitter", "Opposite", "Middle Blocker", "Libero", "Flexible"];
const COLORS = ["#1f5fd1", "#f5b800", "#16a34a", "#db2777", "#7c3aed", "#0891b2", "#ea580c", "#475569"];
interface B { username?: string; password?: string; full_name?: string; country?: string; city?: string; role?: string; number?: number; bio?: string; privacy?: Record<string, unknown> }
const bad = (m: string, s = 400) => NextResponse.json({ error: m }, { status: s });

export async function POST(req: Request) {
  const sb = admin(); if (!sb) return bad("The server is not configured (SUPABASE_SERVICE_ROLE_KEY).", 503);
  if (!(await allow(sb, `signup:${clientIp(req)}`, 6, 3600))) return bad("Too many sign-ups from this network. Try again later.", 429);
  let b: B; try { b = (await req.json()) as B; } catch { return bad("Bad request."); }
  const u = (b.username ?? "").trim().toLowerCase(), pw = b.password ?? "", full = (b.full_name ?? "").trim(), country = (b.country ?? "").trim(), city = (b.city ?? "").trim();
  if (!/^[a-z0-9_]{3,20}$/.test(u)) return bad("Username: 3 to 20 letters, numbers or underscores.");
  if (pw.length < 8 || pw.length > 72 || !/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) return bad("Password: at least 8 characters with a letter and a number.");
  if (full.length < 2 || full.length > 60) return bad("Enter your full name.");
  if (country.length < 2 || country.length > 56 || city.length < 2 || city.length > 40) return bad("Enter your country and city.");
  if (!ROLES.includes(b.role ?? "")) return bad("Choose a role.");
  const number = Math.round(Number(b.number)); if (!(number >= 1 && number <= 99)) return bad("Jersey number must be 1 to 99.");
  const bio = (b.bio ?? "").trim().slice(0, 140), pv = b.privacy ?? {};
  const privacy = { stats: pv.stats !== false, teams: pv.teams !== false, bio: pv.bio !== false, city: pv.city !== false };

  const { data: taken } = await sb.from("players").select("id").ilike("username", u).maybeSingle();
  if (taken) return bad("That username is already taken.", 409);
  const { data: created, error } = await sb.auth.admin.createUser({ email: emailOf(u), password: pw, email_confirm: true, user_metadata: { username: u } });
  if (error || !created.user) return bad(/already|registered/i.test(error?.message ?? "") ? "That username is already taken." : (error?.message ?? "Could not create the account."), 409);
  const id = created.user.id;
  const { error: pe } = await sb.from("players").insert({ id, user_id: id, username: u, name: u, full_name: full, country, city, role: b.role, number, bio, privacy, color: COLORS[u.length % COLORS.length] });
  if (pe) { await sb.auth.admin.deleteUser(id); return bad("Could not create your profile. Please try again.", 500); }
  await audit(sb, "auth.signup", "player", id);
  return NextResponse.json({ ok: true });
}
