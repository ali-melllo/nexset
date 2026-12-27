"use client";
import { useT } from "@/lib/useT";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

export default function MyCourts() {
  const tx = useT();
  const { user } = useAuth(), [courts, setCourts] = useState<{ id: string; name: string; price_toman: number }[]>([]);
  useEffect(() => { if (user) void supabase?.from("spots").select("id,name,price_toman").eq("owner_id", user.id).then((r) => setCourts(r.data ?? [])); }, [user]);
  if (!courts.length) return null;
  return (<section className="mx-auto mt-4 max-w-3xl space-y-2"><h2 className="text-lg font-bold">{tx("My courts")}</h2>
    {courts.map((c) => <Link key={c.id} href={`/spots/${c.id}`} className="flex justify-between rounded-xl border p-3 text-sm"><span>{c.name}</span><span>{c.price_toman > 0 ? tx("Paid") : tx("Free")}</span></Link>)}
    {courts.some((c) => c.price_toman > 0) && <Link href="/owner" className="inline-block rounded-xl bg-brand px-4 py-2 text-sm text-white">{tx("Open payments panel")}</Link>}
  </section>);
}
