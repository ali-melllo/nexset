import T from "@/components/T";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { geoFrom, isRestricted, restrictedList } from "@/lib/geo";

export const dynamic = "force-dynamic";

export default async function Restricted() {
  const geo = geoFrom(await headers(), process.env.GEO_OVERRIDE);
  if (!isRestricted(geo, restrictedList())) redirect("/"); // "Try again" lands here once the VPN is on
  return (
    <div className="grid min-h-dvh place-items-center bg-bg bg-[radial-gradient(circle_at_top,rgba(31,95,209,.25),transparent_60%)] p-5">
      <div className="w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-xl">
        <span className="mx-auto grid size-20 place-items-center rounded-full bg-gold/15 ring-8 ring-gold/5"><ShieldAlert className="text-gold" size={40} /></span>
        <h1 className="mt-5 text-center text-2xl font-bold"><T>{"A VPN is needed in your region"}</T></h1>
        <p className="mt-2 text-center text-sm text-mute"><T>{"We could not open the app from your location ("}</T>{geo.country}{geo.region ? `-${geo.region}` : ""}). Use a VPN to continue:</p>
        <ol className="mt-4 list-inside list-decimal space-y-2 text-sm [&>li]:rounded-xl [&>li]:border [&>li]:border-line [&>li]:p-3">
          <li><T>{"Install a VPN app you trust and connect to a server outside your region."}</T></li>
          <li><T>{"Keep the VPN on and come back to this page."}</T></li>
          <li><T>{"Press"}</T>{" "}<b><T>{"Try again"}</T></b>.</li>
        </ol>
        {/* A plain link on purpose: it makes a fresh server request, so the location is checked again. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="mt-6 block w-full rounded-2xl bg-brand py-3.5 text-center text-sm font-semibold text-white transition hover:brightness-110 active:scale-[.98]"><T>{"Try again"}</T></a>
      </div>
    </div>
  );
}
