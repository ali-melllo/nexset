"use client";
import { createContext, useContext, type ReactNode } from "react";
import { tr } from "@/lib/i18n";
const Ctx = createContext("en");
export const LangProvider = ({ lang, children }: { lang: string; children: ReactNode }) => <Ctx.Provider value={lang}>{children}</Ctx.Provider>;
export const useT = () => { const lang = useContext(Ctx); return (k: string) => tr(lang, k); };
export const setLang = (l: string) => { document.cookie = `lang=${l};path=/;max-age=31536000;samesite=lax`; location.reload(); };
