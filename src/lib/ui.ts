export const CARD = "rounded-2xl border border-line bg-bg [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)] transform-gpu dark:[border:1px_solid_rgba(255,255,255,.1)] dark:[box-shadow:0_-20px_80px_-20px_#ffffff1f_inset]";
export const NOSCROLLBAR = "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden";
export const fmtDate = (iso: string, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tehran", ...o }).format(new Date(iso));
export const fmtToman = (n: number) => (n === 0 ? "Free" : `${n.toLocaleString("en-US")} Toman`);
