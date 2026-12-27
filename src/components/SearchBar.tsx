"use client";
import T from "@/components/T";
import { useT } from "@/lib/useT";
import { useEffect, useRef } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function SearchBar({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const tq = useT();
  return (
    <label className="relative block"><span className="sr-only">{placeholder}</span><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-mute" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="w-full rounded-2xl border border-line bg-surface py-2.5 pl-10 pr-9 text-base outline-none focus:border-brand md:text-sm" />
      {value && <button type="button" onClick={() => onChange("")} aria-label={tq("Clear search")} className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-mute"><X size={14} /></button>}</label>
  );
}
export function Chips({ options, value, onChange, label }: { options: [string, string][]; value: string; onChange: (v: string) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {options.map(([v, l]) => <button key={v} role="radio" aria-checked={value === v} onClick={() => onChange(v)} className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors", value === v ? "bg-brand text-white" : "border border-line text-mute")}><T>{l}</T></button>)}
    </div>
  );
}
// Loads the next page when the button scrolls into view; the button stays for keyboard users and retries.
export function MoreButton({ show, onClick }: { show: boolean; onClick: () => void }) {
  const tl = useT();
  const ref = useRef<HTMLButtonElement>(null), cb = useRef(onClick);
  useEffect(() => { cb.current = onClick; });
  useEffect(() => {
    const el = ref.current; if (!show || !el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); cb.current(); } }, { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  });
  return show ? <button ref={ref} onClick={onClick} className="mx-auto mt-4 block rounded-full border border-line px-6 py-2.5 text-sm font-medium">{tl("Load more")}</button> : null;
}
