import BallMark from "@/components/BallMark";
import { Globe, Home, MapPin, Swords, User, type LucideIcon } from "lucide-react";

export interface NavItem { href: string; label: string; Icon: LucideIcon; also?: string[] }

// Order matters: Spots (map) is the second item, Games (list) is the middle one.
export const NAV: NavItem[] = [
  { href: "/", label: "Home", Icon: Home },
  { href: "/spots", label: "Spots", Icon: MapPin },
  { href: "/games", label: "Games", Icon: BallMark as any },
  { href: "/explore", label: "Explore", Icon: Globe, also: ["/events", "/teams", "/gallery", "/learn", "/tournament-tree", "/auth-team", "/players", "/leaderboard"] },
  { href: "/profile", label: "Profile", Icon: User },
];
// A nav item is active on its own page and on every page that belongs to its section.
export const isActive = (path: string, n: NavItem) =>
  n.href === "/" ? path === "/" : [n.href, ...(n.also ?? [])].some((p) => path === p || path.startsWith(p + "/"));
