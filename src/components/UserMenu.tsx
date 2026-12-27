"use client";
import Media from "@/components/Media";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/lib/auth";
import { LANGS } from "@/lib/i18n";
import { useRoles } from "@/lib/roles";
import { supabase } from "@/lib/supabase";
import { setLang, useT } from "@/lib/useT";

export default function UserMenu({ up = false }: { up?: boolean }) {
  const t = useT();
  const { user, signOut } = useAuth();
  const { isStaff } = useRoles(user?.id ?? "");
  const { resolvedTheme, setTheme } = useTheme();
  const [open, setOpen] = useState(false), [photo, setPhoto] = useState<string | null>(null), [lang, setCurrent] = useState("en");
  const box = useRef<HTMLDivElement>(null);
  const id = user?.id;

  useEffect(() => { setCurrent(document.documentElement.lang || "en"); }, []);
  // Reloaded each time the menu is opened or closed, so a newly uploaded photo shows up.
  useEffect(() => { if (id) void supabase?.from("players").select("avatar_url").eq("id", id).maybeSingle().then((r) => setPhoto(r.data?.avatar_url ?? null)); }, [id, open]);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (!document.querySelector('[role="listbox"]') && !box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector('[role="listbox"]')) setOpen(false); };
    document.addEventListener("pointerdown", down); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", down); document.removeEventListener("keydown", key); };
  }, [open]);

  if (!user) return null;
  const avatar = photo
    ? <Media src={photo} alt="" className="size-7 rounded-full object-cover" onError={() => setPhoto(null)} />
    : <span className="flex size-7 items-center justify-center rounded-full bg-gold text-xs font-bold uppercase text-black">{user.username[0]}</span>;
  const item = "block w-full rounded-lg px-3 py-2 text-start text-sm hover:bg-brand/10";
  const links = [["/profile", "My profile"], ["/players", "The crew"], ...(isStaff ? [["/admin", "Admin"]] : [])];

  return (
    <div ref={box} className="relative">
      <button type="button" aria-label="Account menu" aria-expanded={open} onClick={() => setOpen(!open)} className="flex h-10 items-center gap-2 rounded-full border border-line px-2 pe-3">
        {avatar}<span className="max-w-28 truncate text-sm font-medium">{user.username}</span>
      </button>
      {open && <div className={`absolute z-50 w-56 space-y-1 rounded-2xl border border-line bg-bg p-2 text-ink shadow-xl ${up ? "bottom-full mb-2 start-0" : "top-full mt-2 end-0"}`}>
        {links.map(([href, label]) => <Link key={href} href={href} onClick={() => setOpen(false)} className={item}>{t(label)}</Link>)}
        <button type="button" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")} className={`${item} flex items-center justify-between`}>{t("Theme")}<Sun size={14} className="hidden dark:block" /><Moon size={14} className="dark:hidden" /></button>
        <Select value={lang} onValueChange={setLang}>
          <SelectTrigger aria-label={t("Language")} className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent className="z-[110]">{Object.entries(LANGS).map(([code, name]) => <SelectItem key={code} value={code}>{name}</SelectItem>)}</SelectContent>
        </Select>
        <button type="button" onClick={() => void signOut()} className={item}>{t("Log out")}</button>
      </div>}
    </div>
  );
}
