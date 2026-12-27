"use client";
import { useT } from "@/lib/useT";
import { Download } from "lucide-react";
import { usePwaInstall } from "@/lib/pwa";

// Direct install through the browser's own prompt. Shown only where the browser supports it (Chrome, Edge, Android, desktop).
export default function InstallButton({ className = "" }: { className?: string }) {
  const tl = useT();
  const { canInstall, install, installed } = usePwaInstall();
  if (installed || !canInstall) return null;
  return <button onClick={() => void install()} className={`flex items-center justify-center gap-2 rounded-2xl bg-brand px-4 py-3 text-sm font-semibold text-white active:scale-95 ${className}`}><Download size={16} />{tl("Install app")}</button>;
}
