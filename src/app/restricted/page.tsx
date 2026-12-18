import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { geoFrom, isRestricted, restrictedList } from "@/lib/geo";

export const dynamic = "force-dynamic";

export default async function Restricted() {
  const geo = geoFrom(await headers(), process.env.GEO_OVERRIDE);
  if (!isRestricted(geo, restrictedList())) redirect("/"); // "Try again" lands here once the VPN is on
  return (
    <div className="grid min-h-dvh place-items-center bg-bg p-5">
      <div className="w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-xl">
        <ShieldAlert className="text-gold" size={36} />
        <h1 className="mt-3 text-2xl font-bold">A VPN is needed in your region</h1>
        <p className="mt-2 text-sm text-mute">We could not open the app from your location ({geo.country}{geo.region ? `-${geo.region}` : ""}). Use a VPN to continue:</p>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm">
          <li>Install a VPN app you trust and connect to a server outside your region.</li>
          <li>Keep the VPN on and come back to this page.</li>
          <li>Press <b>Try again</b>.</li>
        </ol>
        {/* A plain link on purpose: it makes a fresh server request, so the location is checked again. */}
        <a href="/" className="mt-6 block w-full rounded-2xl bg-brand py-3.5 text-center text-sm font-semibold text-white">Try again</a>
      </div>
    </div>
  );
}
