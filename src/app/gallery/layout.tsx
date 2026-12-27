import type { Metadata } from "next";
import Stories from "@/components/Stories";
export const metadata: Metadata = { title: "Gallery", description: "Photos and stories from our games." };
export default function Layout({ children }: { children: React.ReactNode }) { return <><Stories />{children}</>; }
