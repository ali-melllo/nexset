"use client";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { useRoles } from "@/lib/roles";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";

export default function UserMenu({ up = false }: { up?: boolean }) {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const { isStaff } = useRoles(user?.id ?? "");
  const { resolvedTheme, setTheme } = useTheme();

  const toggle = () => setTheme(resolvedTheme === "dark" ? "light" : "dark");

  const themeBtn = (
    <div className="flex items-center gap-2">
      {"Theme"}
       <button onClick={toggle} className="rounded-full border border-line p-1.5 text-mute hover:text-ink" aria-label="Toggle theme"><Sun size={10} className="hidden dark:block" /><Moon size={10} className="dark:hidden" /></button>
     
    </div>
  );

  if (!user) return null;
  return (
    <Select value="" onValueChange={(v) => { if (v === "logout") void signOut(); else if(v === "theme") return; else router.push(v); }}>
      <SelectTrigger aria-label="Account menu" className="h-10 rounded-full px-2 pr-3">
        <span className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold text-xs font-bold uppercase text-black">{user.username[0]}</span>
          <span className="max-w-28 truncate text-sm font-medium">{user.username}</span>
        </span>
      </SelectTrigger>
      <SelectContent side={up ? "top" : "bottom"}>
        <SelectItem className="bg-transparent" value="/profile">My profile</SelectItem>
        <SelectItem value="/players">The crew</SelectItem>
        {isStaff && <SelectItem value="/admin">Admin</SelectItem>}
        <SelectItem value="theme">{themeBtn}</SelectItem>

        <SelectItem value="logout">Log out</SelectItem>
      </SelectContent>
    </Select>
  );
}
