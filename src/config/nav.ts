import BallMark from "@/components/BallMark";
import { CircleUserRound, Compass, House, MapPinned, type LucideIcon } from "lucide-react";

export interface NavItem { href: string; label: string; Icon: LucideIcon; also?: string[] }

// Order matters: Spots (map) is the second item, Games (list) is the middle one.
export const NAV: NavItem[] = [
  { href: "/", label: "Home", Icon: House },
  { href: "/spots", label: "Spots", Icon: MapPinned },
  { href: "/games", label: "Games", Icon: BallMark as unknown as LucideIcon },
  { href: "/explore", label: "Explore", Icon: Compass, also: ["/events", "/teams", "/gallery", "/learn", "/tournament-tree", "/auth-team", "/players", "/leaderboard"] },
  { href: "/profile", label: "Profile", Icon: CircleUserRound },
];
// A nav item is active on its own page and on every page that belongs to its section.
export const isActive = (path: string, n: NavItem) =>
  n.href === "/" ? path === "/" : [n.href, ...(n.also ?? [])].some((p) => path === p || path.startsWith(p + "/"));
