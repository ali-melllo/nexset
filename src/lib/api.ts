import { supabase } from "@/lib/supabase";

// fetch() that sends the Supabase access token, so API routes can verify who is calling.
export async function authedFetch(url: string, init: RequestInit = {}) {
  const token = (await supabase?.auth.getSession())?.data.session?.access_token ?? "";
  return fetch(url, { ...init, headers: { "Content-Type": "application/json", ...(init.headers ?? {}), Authorization: `Bearer ${token}` } });
}
