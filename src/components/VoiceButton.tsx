"use client";
import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, Square } from "lucide-react";
import { authedFetch } from "@/lib/api";

// 16 kHz mono WAV, the format the transcription model accepts from every browser.
async function toWav(blob: Blob): Promise<string> {
  const ctx = new AudioContext(), src = await ctx.decodeAudioData(await blob.arrayBuffer());
  const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(src.duration * 16000)), 16000), node = off.createBufferSource();
  node.buffer = src; node.connect(off.destination); node.start();
  const pcm = (await off.startRendering()).getChannelData(0); void ctx.close();
  const v = new DataView(new ArrayBuffer(44 + pcm.length * 2));
  const str = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  str(0, "RIFF"); v.setUint32(4, 36 + pcm.length * 2, true); str(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, "data"); v.setUint32(40, pcm.length * 2, true);
  pcm.forEach((s, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 0x7fff, true));
  const bytes = new Uint8Array(v.buffer); let bin = "";
  for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(bin);
}

export default function VoiceButton({ onText, onError }: { onText: (t: string) => void; onError: (m: string) => void }) {
  const [state, setState] = useState<"idle" | "rec" | "busy">("idle"), [bars, setBars] = useState<number[]>(Array(24).fill(0));
  const stopRef = useRef<() => void>(() => {});
  useEffect(() => () => stopRef.current(), []);
  const start = async () => {
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { return onError("Allow microphone access to use voice input."); }
    const ctx = new AudioContext(), analyser = ctx.createAnalyser(); analyser.fftSize = 64; ctx.createMediaStreamSource(stream).connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount), rec = new MediaRecorder(stream), chunks: Blob[] = [];
    let frame = 0;
    const draw = () => { analyser.getByteFrequencyData(data); setBars(Array.from(data.slice(0, 24), (n) => n / 255)); frame = requestAnimationFrame(draw); };
    draw();
    const timer = setTimeout(() => stopRef.current(), 30000);
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.onstop = async () => {
      cancelAnimationFrame(frame); clearTimeout(timer); stream.getTracks().forEach((t) => t.stop()); void ctx.close(); setState("busy");
      try {
        const r = await authedFetch("/api/transcribe", { method: "POST", body: JSON.stringify({ audio: await toWav(new Blob(chunks, { type: rec.mimeType })) }) });
        const j = (await r.json()) as { text?: string; error?: string };
        if (j.text) onText(j.text); else onError(j.error ?? "No speech was heard.");
      } catch { onError("Voice input failed. Please try again."); }
      setState("idle");
    };
    stopRef.current = () => { if (rec.state !== "inactive") rec.stop(); };
    rec.start(); setState("rec");
  };
  return (<>
    {state === "rec" && <div dir="ltr" aria-label="Recording" className="pointer-events-none absolute inset-x-0 bottom-full mb-2 flex h-14 items-center justify-center gap-1 rounded-2xl border border-line bg-bg shadow-xl">
      {bars.map((b, i) => <span key={i} className="w-1 rounded-full bg-brand transition-[height] duration-75" style={{ height: 4 + b * 40 }} />)}
    </div>}
    <button type="button" disabled={state === "busy"} onClick={() => (state === "rec" ? stopRef.current() : void start())} aria-label={state === "rec" ? "Stop recording" : "Speak your message"} className={`grid size-12 shrink-0 place-items-center rounded-2xl border border-line ${state === "rec" ? "bg-brand text-white" : ""}`}>
      {state === "busy" ? <Loader2 size={18} className="animate-spin" /> : state === "rec" ? <Square size={16} /> : <Mic size={18} />}
    </button>
  </>);
}
