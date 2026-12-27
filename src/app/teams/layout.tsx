import type { Metadata } from "next";
export const metadata: Metadata = { title: "Teams", description: "Volleyball teams ranked by rating." };
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
