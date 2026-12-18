import { BadgeCheck, GraduationCap, Image as ImageIcon, MapPin, MessageCircle, Network, Shield, Swords, Ticket, Trophy, User, Users, type LucideIcon } from "lucide-react";

export interface ExploreItem { id: string; title: string; blurb: string; href: string; Icon: LucideIcon; from: string; to: string; soon?: boolean; hero?: boolean; action?: "chat" }

// `soon: true` shows a "Soon" badge and disables the card. Flip it when the page ships.
export const EXPLORE: ExploreItem[] = [
  { id: "events", title: "Events", blurb: "Tournaments and meetups. Join and pay.", href: "/events", Icon: Ticket, from: "#1f5fd1", to: "#0b2a6b", hero: true },
  { id: "spots", title: "Spots", blurb: "Courts around Tehran on a map. Join or create a game.", href: "/spots", Icon: MapPin, from: "#f5b800", to: "#b97d00", hero: true },
  { id: "gallery", title: "Gallery", blurb: "Photos from our games.", href: "/gallery", Icon: ImageIcon, from: "#27272f", to: "#0b0b0e", hero: true },
  { id: "learn", title: "Learn", blurb: "Workouts and volleyball skills.", href: "/learn", Icon: GraduationCap, from: "#1f5fd1", to: "#f5b800", hero: true },
  { id: "auth-team", title: "Team manager", blurb: "Register your team as a manager.", href: "/auth-team", Icon: BadgeCheck, from: "#0b2a6b", to: "#1f5fd1", hero: true },
  { id: "teams", title: "Teams", blurb: "Every crew, with stats and rosters.", href: "/teams", Icon: Shield, from: "#b97d00", to: "#f5b800" },
  { id: "bracket", title: "Tournament tree", blurb: "Brackets and results.", href: "/tournament-tree", Icon: Network, from: "#0b2a6b", to: "#27272f" },
  { id: "profile", title: "Profile", blurb: "Your card, stats and settings.", href: "/profile", Icon: User, from: "#1f5fd1", to: "#4a86f2" },
  { id: "contact", title: "Ask the assistant", blurb: "Quick answers about the app.", href: "/", Icon: MessageCircle, from: "#f5b800", to: "#1f5fd1", action: "chat" },
  { id: "games", title: "Games", blurb: "Find, join or create a game.", href: "/games", Icon: Swords, from: "#27272f", to: "#1f5fd1" },
  { id: "ranks", title: "Ranks", blurb: "The leaderboard.", href: "/leaderboard", Icon: Trophy, from: "#b97d00", to: "#0b0b0e" },
  { id: "crew", title: "Crew", blurb: "Everyone in the crew.", href: "/players", Icon: Users, from: "#1f5fd1", to: "#0b0b0e" },
];
