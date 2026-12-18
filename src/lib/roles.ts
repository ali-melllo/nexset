"use client";
import { useQuery, withDb } from "@/lib/data";

export function useRoles(uid: string) {
  const q = useQuery<string[]>(() => withDb((sb) => sb.rpc("my_roles")), `roles-${uid}`);
  const roles = q.data ?? [];
  return { roles, isStaff: roles.includes("admin") || roles.includes("organizer"), isAdmin: roles.includes("admin"), loading: q.loading };
}
