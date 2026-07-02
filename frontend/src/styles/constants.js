export const C = {
  bg: "#070B14",
  bgSoft: "#0A101D",
  surface: "#111a2c",
  surface2: "#16213683",
  surfaceSolid: "#162136",
  surfaceHover: "#1c2a44",
  border: "#22304c",
  borderLight: "#2c3d5f",
  green: "#34D399",
  greenDeep: "#0d9668",
  greenDim: "#134735",
  teal: "#22D3EE",
  tealDim: "#123c47",
  amber: "#FBBF24",
  amberDim: "#4a3a12",
  red: "#F87171",
  redDim: "#4a1f1f",
  text: "#E7ECF6",
  textMuted: "#8592AD",
  textFaint: "#54617f",
};

export const FONT_DISPLAY = "'Chakra Petch', sans-serif";
export const FONT_BODY = "'Inter', sans-serif";
export const FONT_MONO = "'JetBrains Mono', monospace";

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function relTime(ts) {
  const diff = Math.max(0, Date.now() - new Date(ts).getTime());
  const min = Math.floor(diff / 60000);
  if (min < 1) return "agora mesmo";
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h}h`;
  const d = Math.floor(h / 24);
  return `há ${d}d`;
}

export function fmtClock(ts) {
  return new Date(ts).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}