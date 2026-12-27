"use client";
import { useT } from "@/lib/useT";

// Translates a message that is only known at run time. Unknown text is shown as it is.
export default function T({ children }: { children: unknown }) {
  const t = useT();
  return <>{typeof children === "string" ? t(children) : (children as React.ReactNode)}</>;
}
