"use client";
import T from "@/components/T";
import { Children, isValidElement, type ReactNode } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// shadcn Select that accepts <option> children, so it drops in where a native <select> was.
interface Props { value: string | number; onChange: (e: { target: { value: string } }) => void; children: ReactNode; className?: string; required?: boolean; disabled?: boolean; "aria-label"?: string }
export default function FormSelect({ value, onChange, children, className, required, disabled, ...p }: Props) {
  const options = Children.toArray(children).filter(isValidElement<{ value?: string | number; children?: ReactNode; disabled?: boolean }>).map((o) => ({
    value: String(o.props.value ?? Children.toArray(o.props.children).join("")), label: o.props.children, disabled: o.props.disabled,
  }));
  return (
    <Select value={String(value)} onValueChange={(v) => onChange({ target: { value: v } })} required={required} disabled={disabled}>
      <SelectTrigger className={className} aria-label={p["aria-label"]}><SelectValue placeholder={options.find((o) => !o.value)?.label} /></SelectTrigger>
      <SelectContent className="z-[110]">{options.filter((o) => o.value).map((o) => <SelectItem key={o.value} value={o.value} disabled={o.disabled}><T>{o.label}</T></SelectItem>)}</SelectContent>
    </Select>
  );
}
