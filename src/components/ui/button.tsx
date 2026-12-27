import * as React from "react";
import { cn } from "@/lib/utils";

const VARIANTS = {
  default: "bg-brand text-white hover:brightness-110",
  outline: "border border-line hover:bg-brand/10",
  ghost: "hover:bg-brand/10",
  link: "underline underline-offset-4",
} as const;
const SIZES = { default: "px-4 py-2 text-sm", sm: "px-3 py-1.5 text-xs", lg: "px-5 py-3 text-base" } as const;

export function Button({ className, variant = "default", size = "default", type = "button", ...props }: React.ComponentProps<"button"> & { variant?: keyof typeof VARIANTS; size?: keyof typeof SIZES }) {
  return <button type={type} className={cn("inline-flex items-center justify-center gap-2 rounded-xl font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-brand active:scale-[.98] disabled:pointer-events-none disabled:opacity-50", VARIANTS[variant], SIZES[size], className)} {...props} />;
}
