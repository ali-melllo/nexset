import type { SupabaseClient } from "@supabase/supabase-js";

// The assistant's only tool is read-only. Joining is done by the user, with a button in the chat.
export const TOOLS = [{ type: "function", function: { name: "search_games", description: "Search upcoming volleyball games that still have free places. Use it whenever the user wants to find, see or join a game. Omit filters the user did not mention.", parameters: { type: "object", properties: {
  format: { type: "string", enum: ["2v2", "3v3", "4v4", "6v6"] },
  from_date: { type: "string", description: "YYYY-MM-DD, first day wanted" },
  to_date: { type: "string", description: "YYYY-MM-DD, last day wanted" },
  place: { type: "string", description: "Part of a spot or area name, as stored" },
  environment: { type: "string", enum: ["indoor", "outdoor"] },
  free_only: { type: "boolean" },
} } } }];

export interface Found { id: string; format: string; spot_name: string; spot_area: string; starts_at: string; left: number }
export const localDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran" }).format(d);

export async function searchGames(sb: SupabaseClient, rawArgs: string): Promise<Found[]> {
  let a: { format?: string; from_date?: string; to_date?: string; place?: string; environment?: string; free_only?: boolean } = {};
  try { a = JSON.parse(rawArgs || "{}") ?? {}; } catch { /* no filters */ }
  const { data, error } = await sb.from("game_cards").select("id,format,spot_name,spot_area,starts_at,players_count,max_players,price_toman,environment").eq("is_active", true).order("starts_at").limit(200);
  if (error) throw new Error("search failed");
  const place = String(a.place ?? "").toLowerCase();
  return (data ?? []).filter((g) => {
    const day = localDay(new Date(g.starts_at));
    return g.players_count < g.max_players && (!a.format || g.format === a.format) && (!a.from_date || day >= a.from_date) && (!a.to_date || day <= a.to_date)
      && (!place || `${g.spot_name} ${g.spot_area}`.toLowerCase().includes(place)) && (!a.environment || g.environment === a.environment) && (!a.free_only || g.price_toman === 0);
  }).slice(0, 4).map((g) => ({ id: g.id, format: g.format, spot_name: g.spot_name, spot_area: g.spot_area, starts_at: g.starts_at, left: g.max_players - g.players_count }));
}
