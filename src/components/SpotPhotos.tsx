"use client";
import { useT } from "@/lib/useT";
import Media from "@/components/Media";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function SpotPhotos({ id }: { id: string }) {
  const tq = useT();
  const [images, setImages] = useState<string[]>([]);
  useEffect(() => { void supabase?.from("spots").select("images").eq("id", id).maybeSingle().then((r) => setImages((r.data?.images as string[]) ?? [])); }, [id]);
  if (!images.length) return null;
  return (<div aria-label={tq("Spot photos")} className="mx-auto mb-4 flex max-w-3xl snap-x snap-mandatory gap-3 overflow-x-auto">
    {images.map((src) => <Media decoding="async" key={src} src={src} alt="" loading="lazy" className="aspect-video w-[85%] shrink-0 snap-center rounded-2xl object-cover" />)}
  </div>);
}
