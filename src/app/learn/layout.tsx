import type { Metadata } from "next";
export const metadata: Metadata = { title: "Learn", description: "Learn volleyball skills and positions." };
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
