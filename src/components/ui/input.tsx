import * as React from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input className={cn("flex w-full rounded-xl border border-line bg-bg p-3 text-base text-ink outline-none transition placeholder:text-mute focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-50", className)} {...props} />;
}
