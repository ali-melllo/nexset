// Region restriction helpers. No Node-only imports, so this file also runs in middleware (Edge runtime).
//
// Vercel adds these headers to every request (they do NOT exist on localhost or other hosts):
//   x-vercel-ip-country         ISO 3166-1 country code, for example "IR"
//   x-vercel-ip-country-region  region part of the ISO 3166-2 code, for example "07" (the first-level region)
// A region code is only unique inside its country, so the two headers are always compared together.

export interface Geo { country: string; region: string; source: "vercel" | "override" | "none" }

// RESTRICTED_REGIONS is a comma separated list. Each entry is either
//   "IR"     the whole country, or
//   "IR-07"  one region of that country (the value Vercel puts in x-vercel-ip-country-region)
export const parseRestricted = (raw: string | undefined): string[] =>
  (raw ?? "").split(",").map((s) => s.trim().toUpperCase()).filter(Boolean);

// GEO_OVERRIDE=IR-07 lets you test the gate on localhost. It is ignored in production builds.
export function geoFrom(h: Headers, override?: string): Geo {
  const country = (h.get("x-vercel-ip-country") ?? "").trim().toUpperCase();
  const region = (h.get("x-vercel-ip-country-region") ?? "").trim().toUpperCase();
  if (country) return { country, region, source: "vercel" };
  if (override && process.env.NODE_ENV !== "production") {
    const [c = "", r = ""] = override.trim().toUpperCase().split("-");
    if (c) return { country: c, region: r, source: "override" };
  }
  return { country: "", region: "", source: "none" };
}

export function isRestricted(g: Geo, list: string[]): boolean {
  if (!g.country) return false; // unknown location: never block
  return list.some((entry) => {
    const [c, r] = entry.split("-");
    return c === g.country && (r === undefined || r === "" || r === g.region);
  });
}

export const restrictedList = () => parseRestricted([process.env.RESTRICTED_REGIONS, process.env.RESTRICTED_COUNTRIES].filter(Boolean).join(","));
