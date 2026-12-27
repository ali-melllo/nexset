"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState, type ImgHTMLAttributes } from "react";

// <img> that shows a pulsing skeleton in its own box until the picture has loaded.
export default function Media({ className = "", onLoad, onError, src, alt = "", ...p }: ImgHTMLAttributes<HTMLImageElement>) {
  const ref = useRef<HTMLImageElement>(null), [done, setDone] = useState(false);
  useEffect(() => { setDone(Boolean(ref.current?.complete)); }, [src]);
  return <img ref={ref} src={src} alt={alt} {...p} className={`${className} ${done ? "" : "animate-pulse bg-brand/20"}`} onLoad={(e) => { setDone(true); onLoad?.(e); }} onError={(e) => { setDone(true); onError?.(e); }} />;
}
