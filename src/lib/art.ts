const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const PAL = [["#0b2a6b", "#1f5fd1", "#f5b800"], ["#1f1147", "#7c3aed", "#f9a8d4"], ["#0b3d2e", "#16a34a", "#fde68a"], ["#3b0d0d", "#dc2626", "#fbbf24"], ["#0f172a", "#0891b2", "#e0f2fe"], ["#2a1305", "#ea580c", "#fef3c7"]];

// A small illustrated volleyball scene, generated from any text. Used until a real photo is uploaded.
export function artUri(seed: string): string {
  const h = hash(seed), [a, b, c] = PAL[h % PAL.length];
  const bx = 120 + (h % 160), by = 70 + ((h >> 4) % 50), p1 = 70 + ((h >> 8) % 60), p2 = 250 + ((h >> 12) % 60);
  const person = (x: number) => `<circle cx="${x}" cy="226" r="9" fill="#0b0b0e" opacity=".8"/><rect x="${x - 8}" y="236" width="16" height="30" rx="7" fill="#0b0b0e" opacity=".8"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`
    + `<rect width="400" height="300" fill="url(#g)"/><circle cx="${60 + (h % 280)}" cy="58" r="${26 + (h % 3) * 6}" fill="${c}" opacity=".9"/>`
    + `<path d="M0 300 L70 200 L330 200 L400 300Z" fill="${c}" opacity=".18"/><path d="M70 200 H330 M35 250 H365" stroke="#fff" stroke-opacity=".7" stroke-width="3" fill="none"/>`
    + `<path d="M92 205 H308" stroke="#fff" stroke-width="2.5"/><rect x="88" y="168" width="5" height="48" rx="2" fill="#fff"/><rect x="307" y="168" width="5" height="48" rx="2" fill="#fff"/>`
    + `<path d="M93 178 H307 M93 190 H307" stroke="#fff" stroke-opacity=".45"/>${person(p1)}${person(p2)}`
    + `<circle cx="${bx}" cy="${by}" r="13" fill="#fff"/><path d="M${bx - 11} ${by - 4} Q${bx} ${by + 6} ${bx + 11} ${by - 4}" stroke="${b}" stroke-width="2" fill="none"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
export const photoSrc = (url: string) => (url.startsWith("art:") ? artUri(url.slice(4)) : url);

// Resizes a picked photo in the browser and returns a compact JPEG data URL.
export async function resizePhoto(file: File, max = 1100, quality = 0.72): Promise<string> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const ctx = c.getContext("2d"); if (!ctx) throw new Error("Your browser cannot resize images.");
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", quality);
}
