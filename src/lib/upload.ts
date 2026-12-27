import { supabase } from "@/lib/supabase";

export const MAX_BYTES = 100 * 1024;
async function shrink(file: File, maxEdge: number, max = MAX_BYTES): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  let scale = Math.min(1, maxEdge / Math.max(bmp.width, bmp.height));
  for (let i = 0; i < 8; i++) {
    const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(bmp.width * scale)); c.height = Math.max(1, Math.round(bmp.height * scale));
    const ctx = c.getContext("2d"); if (!ctx) throw new Error("Your browser cannot resize images.");
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    for (const q of [0.82, 0.7, 0.58, 0.46]) {
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", q));
      if (blob && blob.size <= max) return blob;
    }
    scale *= 0.8;
  }
  throw new Error("This image is too detailed to fit in the size limit. Try a smaller picture.");
}
const fail = async (r: Response, fallback: string) => ((await r.json().catch(() => ({}))) as { error?: string }).error ?? fallback;

// Resize in the browser (max 100 KB), then send it to our server, which checks it and stores it.
export async function uploadImage(kind: "avatar" | "gallery" | "story", file: File, meta: { caption?: string; game?: string } = {}): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
  const blob = await shrink(file, kind === "avatar" ? 384 : kind === "story" ? 1600 : 1000, kind === "story" ? 500 * 1024 : MAX_BYTES);
  const form = new FormData();
  form.append("kind", kind); form.append("file", blob, "photo.jpg");
  if (meta.caption) form.append("caption", meta.caption);
  if (meta.game) form.append("game", meta.game);
  const token = (await supabase?.auth.getSession())?.data.session?.access_token ?? "";
  const r = await fetch("/api/upload", { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form }); // no Content-Type: the browser sets the multipart boundary
  if (!r.ok) throw new Error(await fail(r, "Upload failed."));
  return ((await r.json()) as { url: string }).url;
}
