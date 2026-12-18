import { NextResponse } from "next/server";
import { geoFrom, isRestricted, restrictedList } from "@/lib/geo";

export const dynamic = "force-dynamic";
// Diagnostics: open /api/region on your deployed site to see what Vercel detected for you.
// Real blocking happens in src/middleware.ts.
export async function GET(req: Request) {
  const geo = geoFrom(req.headers, process.env.GEO_OVERRIDE);
  return NextResponse.json({ country: geo.country, region: geo.region, source: geo.source, restricted: isRestricted(geo, restrictedList()), list: restrictedList() });
}
