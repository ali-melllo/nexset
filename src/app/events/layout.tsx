import type { Metadata } from "next";
export const metadata: Metadata = { title: "Events", description: "Volleyball tournaments and meetups." };
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
