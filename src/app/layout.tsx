import Tilt from "@/components/Tilt";
import Intro from "@/components/Intro";
import { cookies } from "next/headers";
import { isRtl } from "@/lib/i18n";
import { LangProvider } from "@/lib/useT";
import type { Metadata, Viewport } from "next";
import { Oxanium, Vazirmatn } from "next/font/google";
import "./globals.css";
import Shell from "@/components/Shell";
import BottomNav from "@/components/BottomNav";
import NavProgress from "@/components/NavProgress";
import PwaRegister from "@/components/PwaRegister";
import { BRAND } from "@/config/brand";
import ThemeColorSync from "@/components/ThemeColorSync";

const vazir = Vazirmatn({ subsets: ["arabic", "latin"], variable: "--font-vazir", display: "swap" });
const oxanium = Oxanium({ subsets: ["latin"], variable: "--font-oxanium", display: "swap", weight: ["400", "500", "600", "700" , "800"] });

export const metadata: Metadata = {
  title: { default: BRAND.name, template: `%s | ${BRAND.name}` }, description: BRAND.tagline, applicationName: BRAND.name,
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

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = (await cookies()).get("lang")?.value ?? "en";
  return (
    <html lang={lang} dir={isRtl(lang) ? "rtl" : "ltr"} suppressHydrationWarning className={`${oxanium.variable} ${vazir.variable} ${oxanium.className} dark`}>
      <body className="overflow-x-hidden">
        <LangProvider lang={lang}>
        <Intro name={BRAND.name} />
        {process.env.NEXT_PUBLIC_SUPABASE_URL && <link rel="preconnect" href={process.env.NEXT_PUBLIC_SUPABASE_URL} />}
        <Tilt />
        <ThemeColorSync />
        <NavProgress />
        <Shell>{children}</Shell>
        <BottomNav />
        <PwaRegister />
        </LangProvider>
      </body>
    </html>
  );
} 
