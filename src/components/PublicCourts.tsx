"use client";
import { useT } from "@/lib/useT";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function PublicCourts({ username }: { username: string }) {
  const tx = useT();
  const [courts, setCourts] = useState<{ id: string; name: string; price_toman: number }[]>([]);
  useEffect(() => { void supabase?.rpc("public_courts", { p_username: username }).then((r) => setCourts(r.data ?? [])); }, [username]);
  if (!courts.length) return null;
  return (<section className="mx-auto mt-4 max-w-3xl space-y-2"><h2 className="text-lg font-bold">{tx("Courts")}</h2>
    {courts.map((c) => <Link key={c.id} href={`/spots/${c.id}`} className="flex justify-between rounded-xl border p-3 text-sm"><span>{c.name}</span><span>{c.price_toman > 0 ? tx("Paid") : tx("Free")}</span></Link>)}
  </section>);
}
