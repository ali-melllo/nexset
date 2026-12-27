"use client";
import T from "@/components/T";
import { useT } from "@/lib/useT";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Eye, EyeOff, Loader2, Minus, Plus } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

const ROLES = ["Setter", "Outside Hitter", "Opposite", "Middle Blocker", "Libero", "Flexible"];
const COUNTRIES = ["Iran", "Afghanistan", "Armenia", "Azerbaijan", "Australia", "Canada", "France", "Germany", "Italy", "Netherlands", "Sweden", "Turkey", "United Arab Emirates", "United Kingdom", "United States"];
const STEPS = ["Account", "About you", "Your game", "Privacy"];
const PRIV = [["stats", "Show my stats"], ["teams", "Show my teams"], ["bio", "Show my bio"], ["city", "Show my city"]] as const;
const field = "w-full rounded-2xl border border-line bg-bg px-4 py-3.5 text-base outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/15 md:text-sm";

export default function SignupFlow() {
  const tq = useT();
  const tl = useT();
  const { signUp } = useAuth();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [f, setF] = useState({ username: "", password: "", full_name: "", country: "Iran", city: "Tehran", role: "Flexible", number: 7, bio: "" });
  const [priv, setPriv] = useState({ stats: true, teams: true, bio: true, city: true });
  const set = (k: keyof typeof f, v: string | number) => setF((x) => ({ ...x, [k]: v }));

  const check = (i: number): string | null => {
    if (i === 0) {
      if (!/^[a-z0-9_]{3,20}$/.test(f.username.trim().toLowerCase())) return "Username: 3 to 20 letters, numbers or underscores.";
      if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/[0-9]/.test(f.password)) return "Password: at least 8 characters with a letter and a number.";
    }
    if (i === 1) { if (f.full_name.trim().length < 2) return "Enter your full name."; if (f.country.trim().length < 2 || f.city.trim().length < 2) return "Enter your country and city."; }
    return null;
  };
  const go = (to: number) => { if (to > step) { const e = check(step); if (e) { setErr(e); return; } } setErr(null); setDir(to > step ? 1 : -1); setStep(to); };
  const finish = async () => {
    const e = check(0) ?? check(1); if (e) { setErr(e); return; }
    setBusy(true); setErr(null);
    const msg = await signUp({ ...f, username: f.username.trim().toLowerCase(), privacy: priv });
    setBusy(false); if (msg) setErr(msg);
  };

  return (
    <motion.div layout transition={{ layout: { duration: 0.2, ease: "easeOut" } }}>
      <div className="mb-3 flex gap-1.5" aria-label={`Step ${step + 1} of ${STEPS.length}: ${STEPS[step]}`}>
        {STEPS.map((l, i) => (
          <span key={l} className={cn("h-1.5 flex-1 rounded-full transition-colors", i <= step ? "bg-brand" : "bg-line")} />
        ))}
      </div>
      <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-mute">{tl("Step")}{" "}{step + 1} · {STEPS[step]}</p>

      <AnimatePresence mode="popLayout" initial={false} custom={dir}>
        <motion.div
          key={step}
          custom={dir}
          initial={{ opacity: 0, x: dir * 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: dir * -24 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
          className="space-y-3"
        >
          {step === 0 && (<>
            <input value={f.username} onChange={(e) => set("username", e.target.value)} autoComplete="username" autoCapitalize="none" placeholder={tl("Username")} aria-label={tq("Username")} className={field} />
            <div className="relative"><input value={f.password} onChange={(e) => set("password", e.target.value)} type={show ? "text" : "password"} autoComplete="new-password" placeholder={tl("Password (8+ characters)")} aria-label={tq("Password")} className={cn(field, "pr-12")} />
              <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-mute">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
            <p className="text-xs text-mute">{tl("Your username is public on your player page. No email needed.")}</p>
          </>)}
          {step === 1 && (<>
            <input value={f.full_name} onChange={(e) => set("full_name", e.target.value)} autoComplete="name" placeholder={tl("Full name")} aria-label={tq("Full name")} className={field} />
            <input value={f.country} onChange={(e) => set("country", e.target.value)} list="vc-countries" placeholder={tl("Country")} aria-label={tq("Country")} className={field} />
            <datalist id="vc-countries">{COUNTRIES.map((c) => <option key={c} value={c} />)}</datalist>
            <input value={f.city} onChange={(e) => set("city", e.target.value)} placeholder={tl("City")} aria-label={tq("City")} className={field} />
          </>)}
          {step === 2 && (<>
            <div className="grid grid-cols-2 gap-2">{ROLES.map((r) => <button key={r} type="button" aria-pressed={f.role === r} onClick={() => set("role", r)} className={cn("rounded-xl border py-2.5 text-xs font-semibold transition-colors", f.role === r ? "border-brand bg-brand text-white" : "border-line text-mute")}>{r}</button>)}</div>
            <div className="flex items-center justify-between rounded-2xl border border-line px-4 py-2"><span className="text-sm text-mute">{tl("Jersey number")}</span>
              <span className="flex items-center gap-3"><button type="button" aria-label={tq("Lower number")} onClick={() => set("number", Math.max(1, f.number - 1))} className="grid size-9 place-items-center rounded-full border border-line"><Minus size={16} /></button><b className="w-8 text-center text-lg tabular-nums">{f.number}</b><button type="button" aria-label={tq("Higher number")} onClick={() => set("number", Math.min(99, f.number + 1))} className="grid size-9 place-items-center rounded-full border border-line"><Plus size={16} /></button></span></div>
          </>)}
          {step === 3 && (<>
            <div className="grid grid-cols-2 gap-2">{PRIV.map(([k, l]) => <button key={k} type="button" role="switch" aria-checked={priv[k]} onClick={() => setPriv({ ...priv, [k]: !priv[k] })} className={cn("flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs font-medium", priv[k] ? "border-brand/50 bg-brand/10" : "border-line text-mute")}><T>{l}</T><span className={cn("h-5 w-9 rounded-full p-0.5 transition-colors", priv[k] ? "bg-brand" : "bg-line")}><span className={cn("block size-4 rounded-full bg-white transition-transform", priv[k] && "translate-x-4")} /></span></button>)}</div>
            <textarea value={f.bio} onChange={(e) => set("bio", e.target.value)} maxLength={140} rows={3} placeholder={tl("A short bio (optional)")} aria-label={tq("Bio")} className={cn(field, "resize-none max-h-20")} />
          </>)}
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>
        {err && (
          <motion.p
            layout
            role="alert"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-3 overflow-hidden rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-500"
          >
            {err}
          </motion.p>
        )}
      </AnimatePresence>

      <motion.div layout className="mt-4 flex gap-3">
        {step > 0 && <button type="button" onClick={() => go(step - 1)} className="rounded-2xl border border-line px-5 py-3.5 text-sm font-medium">{tl("Back")}</button>}
        {step < 3 ? <button type="button" onClick={() => go(step + 1)} className="flex-1 rounded-2xl bg-brand py-3.5 text-sm font-semibold text-white active:scale-[0.98]">{tl("Continue")}</button>
          : <button type="button" onClick={() => void finish()} disabled={busy} className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-brand py-3.5 text-sm font-semibold text-white disabled:opacity-60">{busy && <Loader2 size={18} className="animate-spin" />}{tl("Create account")}</button>}
      </motion.div>
    </motion.div>
  );
}
