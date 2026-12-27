import Media from "@/components/Media";
import type { Player } from "@/lib/store";

export default function Avatar({ p, size = 36 }: { p: Pick<Player, "name" | "color" | "avatar_url">; size?: number }) {
  if (p.avatar_url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <Media decoding="async" src={p.avatar_url} alt={p.name} title={p.name} width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />;
  }
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white" style={{ width: size, height: size, background: p.color, fontSize: size * 0.4 }} title={p.name}>
      {p.name[0]}
    </span>
  );
}
