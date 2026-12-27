import type { Metadata } from "next";
export const metadata: Metadata = { title: "Volleyball spots", description: "Find indoor, outdoor and beach volleyball courts." };
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
