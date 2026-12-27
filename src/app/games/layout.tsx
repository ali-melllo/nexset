import type { Metadata } from "next";
export const metadata: Metadata = { title: "Games", description: "Join an open volleyball game or create your own." };
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
