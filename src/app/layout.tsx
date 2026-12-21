import type { Metadata, Viewport } from "next";
import { Oxanium } from "next/font/google";
import "./globals.css";
import Shell from "@/components/Shell";
import BottomNav from "@/components/BottomNav";
import NavProgress from "@/components/NavProgress";
import PwaRegister from "@/components/PwaRegister";
import { BRAND } from "@/config/brand";
import ThemeColorSync from "@/components/ThemeColorSync";

const oxanium = Oxanium({ subsets: ["latin"], variable: "--font-oxanium", display: "swap", weight: ["400", "500", "600", "700" , "800"] });

export const metadata: Metadata = {
  title: BRAND.name, description: BRAND.tagline, applicationName: BRAND.name,
  appleWebApp: { capable: true, title: BRAND.name, statusBarStyle: "default" },
  icons: { icon: "/icons/icon-512.png", apple: "/icons/icon-512.png" },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // themeColor: [
  //   { media: "(prefers-color-scheme: light)", color: "#f8f4ec" },
  //   { media: "(prefers-color-scheme: dark)", color: "#0d0d10" },
  // ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${oxanium.variable} ${oxanium.className} dark`}>
      <body className="overflow-x-hidden">
        <ThemeColorSync />
        <NavProgress />
        <Shell>{children}</Shell>
        <BottomNav />
        <PwaRegister />
      </body>
    </html>
  );
} 
