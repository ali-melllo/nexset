import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cached: SupabaseClient | null = null;
// Service-role client: bypasses RLS. Server only, never import this from client code.
export function admin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return (cached ??= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }));
}
export const clientIp = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";

// Database-backed rate limit (works on serverless). Returns false when the caller is over the limit.
export async function allow(sb: SupabaseClient, key: string, max: number, seconds: number): Promise<boolean> {
  const { data, error } = await sb.rpc("rate_limit", { p_key: key, p_max: max, p_seconds: seconds });
  return error ? false : data === true; // fail closed
}
// Identity from the verified Supabase session token, never from the request body.
export async function playerFrom(req: Request, sb: SupabaseClient): Promise<{ uid: string; playerId: string; name: string } | null> {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data, error } = await sb.auth.getUser(token);
  if (error || !data.user) return null;
  const { data: p } = await sb.from("players").select("id,name").eq("user_id", data.user.id).maybeSingle();
  return p ? { uid: data.user.id, playerId: (p as { id: string }).id, name: (p as { name: string }).name } : null;
}
export const audit = (sb: SupabaseClient, action: string, entity: string, id: string, detail: Record<string, unknown> = {}) => sb.rpc("audit", { a: action, e: entity, eid: id, d: detail });
