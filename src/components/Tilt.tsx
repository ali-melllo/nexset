"use client";
import { useEffect } from "react";

// 3D tilt that follows the mouse on [data-tilt] cards. Off for touch screens and reduced motion.
export default function Tilt() {
  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let card: HTMLElement | null = null;
    const reset = () => { if (card) card.style.transform = ""; card = null; };
    const move = (e: PointerEvent) => {
      const el = (e.target as Element).closest<HTMLElement>("[data-tilt]");
      if (el !== card) reset();
      if (!el) return;
      card = el;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transition = "transform .12s ease-out";
      el.style.transform = `perspective(900px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg) translateY(-2px)`;
    };
    document.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", reset);
    return () => { reset(); document.removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", reset); };
  }, []);
  return null;
}
