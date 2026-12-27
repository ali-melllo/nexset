import Media from "@/components/Media";
/* eslint-disable @next/next/no-img-element */
// Swipeable photos for a spot card. With one photo it renders just that photo.
export default function CardPhotos({ images, fallback }: { images?: string[] | null; fallback: string }) {
  const list = images?.length ? images : [fallback];
  return (
    <div dir="ltr" className="flex h-full w-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]" onPointerDownCapture={(e) => { if (list.length > 1) e.stopPropagation(); }} onTouchStartCapture={(e) => { if (list.length > 1) e.stopPropagation(); }} onMouseDownCapture={(e) => { if (list.length > 1) e.stopPropagation(); }}>
      {list.map((src) => <Media decoding="async" key={src} src={src} alt="" loading="lazy" className="h-full w-full shrink-0 snap-center object-cover" />)}
    </div>
  );
}
