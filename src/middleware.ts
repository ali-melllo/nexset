import { NextResponse, type NextRequest } from "next/server";
import { geoFrom, isRestricted, restrictedList } from "@/lib/geo";

// Runs before every page and API request, on the server. The decision is made from Vercel's geo headers
// (x-vercel-ip-country and x-vercel-ip-country-region), so it cannot be skipped from the browser.
export function middleware(req: NextRequest) {
  const geo = geoFrom(req.headers, process.env.GEO_OVERRIDE);
  if (!isRestricted(geo, restrictedList())) return NextResponse.next();
  if (req.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "This service is not available in your region." }, { status: 451 });
  }
  return NextResponse.redirect(new URL("/restricted", req.url));
}

export const config = {
  // Everything except static assets and the restricted page itself.
  matcher: ["/((?!_next/static|_next/image|restricted|favicon.ico|sw.js|manifest.webmanifest|icons/|images/).*)"],
};
