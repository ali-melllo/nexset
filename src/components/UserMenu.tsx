"use client";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { useRoles } from "@/lib/roles";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";

export default function UserMenu({ up = false }: { up?: boolean }) {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const { isStaff } = useRoles(user?.id ?? "");
  if (!user) return null;
  return (
    <Select value="" onValueChange={(v) => { if (v === "logout") void signOut(); else router.push(v); }}>
      <SelectTrigger aria-label="Account menu" className="h-10 rounded-full px-2 pr-3">
        <span className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold text-xs font-bold uppercase text-black">{user.username[0]}</span>
          <span className="max-w-28 truncate text-sm font-medium">{user.username}</span>
        </span>
      </SelectTrigger>
      <SelectContent side={up ? "top" : "bottom"}>
        <SelectItem value="/profile">My profile</SelectItem>
        <SelectItem value="/players">The crew</SelectItem>
        {isStaff && <SelectItem value="/admin">Admin</SelectItem>}
        <SelectItem value="logout">Log out</SelectItem>
      </SelectContent>
    </Select>
  );
}
