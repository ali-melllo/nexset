"use client";
import { useT } from "@/lib/useT";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DateField, TimeField } from "@/components/DateField";
import FormSelect from "@/components/FormSelect";
import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { useRoles } from "@/lib/roles";
import { supabase } from "@/lib/supabase";

const PLAYERS = { "2v2": 4, "4v4": 8, "6v6": 12 } as const;
type F = keyof typeof PLAYERS;
const box = "mt-1 w-full rounded-xl border border-line bg-bg p-3 text-base";

export default function NewEvent() {
  const tz = useT();
  const { user } = useAuth(), { isStaff } = useRoles(user?.id ?? "");
  const [f, setF] = useState({ title: "", country: "", venue: "", starts: "", fee: 0 });
  const [courts, setCourts] = useState<F[]>(["6v6"]), [capacity, setCapacity] = useState<number | null>(null);
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [made, setMade] = useState("");
  const players = courts.reduce((n, c) => n + PLAYERS[c], 0);
  if (!isStaff) return <p className="p-4">Only staff can create events.</p>;
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || busy) return;
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(f.starts)) return setMsg("Pick a date and time.");
    if (!courts.length) return setMsg("Add at least one court.");
    setBusy(true); setMsg("");
    const id = crypto.randomUUID();
    const { error } = await supabase.from("events").insert({ id, title: f.title.trim(), country: f.country.trim(), venue: f.venue.trim(), starts_at: new Date(f.starts).toISOString(), fee_toman: f.fee, capacity: capacity ?? players, format: courts[0], courts: courts.map((format, i) => ({ name: `Court ${i + 1}`, format })) });
    setBusy(false);
    if (error) return setMsg(error.message);
    setMade(id); setMsg("Event created");
  };
  const text = (key: "title" | "country" | "venue" | "starts", label: string, type = "text") => (
    <label className="block text-sm">{label}<Input required type={type} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} className="mt-1" /></label>);
  return (<form onSubmit={(e) => void save(e)} className="mx-auto max-w-xl space-y-3">
    <h1 className="text-xl font-bold">New event</h1>
    {text("title", "Title")}{text("country", "Country")}{text("venue", "Venue")}<div className="text-sm">Date<DateField value={f.starts.split("T")[0]} onChange={(d) => setF({ ...f, starts: `${d}T${f.starts.split("T")[1] ?? ""}` })} /></div>
    <div className="text-sm">Start time<TimeField value={f.starts.split("T")[1] ?? ""} onChange={(t) => setF({ ...f, starts: `${f.starts.split("T")[0]}T${t}` })} /></div>
    <label className="block text-sm">Entry fee (Toman)<Input type="number" min={0} value={f.fee} onChange={(e) => setF({ ...f, fee: Number(e.target.value) })} className="mt-1" /></label>
    <fieldset className="space-y-2"><legend className="text-sm">Courts</legend>
      {courts.map((c, i) => <div key={i} className="flex items-center gap-2"><span className="text-sm">Court {i + 1}</span>
        <FormSelect aria-label={`Court ${i + 1} type`} value={c} onChange={(e) => setCourts(courts.map((x, j) => (j === i ? (e.target.value as F) : x)))} className={box}>{Object.keys(PLAYERS).map((k) => <option key={k} value={k}>{k === "2v2" ? "2v2 beach" : k}</option>)}</FormSelect>
        <Button variant="link" onClick={() => setCourts(courts.filter((_, j) => j !== i))}>{tz("Remove")}</Button></div>)}
      <Button variant="outline" onClick={() => setCourts([...courts, "6v6"])}>Add court</Button>
    </fieldset>
    <label className="block text-sm">Capacity (the courts hold {players} players at once)<Input type="number" min={1} value={capacity ?? players} onChange={(e) => setCapacity(Number(e.target.value))} className="mt-1" /></label>
    <Button type="submit" size="lg" disabled={busy || Boolean(made)} className="w-full">Create event</Button>
    <p role="status" className="text-sm">{msg} {made && <Link href={`/events/${made}`} className="underline">{tz("Open event")}</Link>}</p>
  </form>);
}
