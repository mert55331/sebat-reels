import { loadFont as loadNunito } from "@remotion/google-fonts/Nunito";
import { loadFont as loadFraunces } from "@remotion/google-fonts/Fraunces";
import { loadFont as loadAmiriQuran } from "@remotion/google-fonts/AmiriQuran";
import { Easing } from "remotion";

export const { fontFamily } = loadNunito("normal", { weights: ["400", "600", "700", "800", "900"], subsets: ["latin", "latin-ext"] });
export const { fontFamily: serif } = loadFraunces("normal", { weights: ["400", "600", "700", "900"], subsets: ["latin", "latin-ext"] });
export const { fontFamily: quranFont } = loadAmiriQuran("normal", { weights: ["400"], subsets: ["arabic"] });

// Sebat koyu teması (sitedeki renkler)
export const C = {
  bg: "#090D1A",
  surface: "#121833",
  ink: "#ECEFFA",
  muted: "#9AA3C7",
  pri1: "#8F9BFF",
  pri2: "#B4A5FF",
  logo1: "#6B7BFF",
  logo2: "#4E5CF0",
  sun: "#FF7A59",
  gold: "#E8B85C",
  goldSoft: "#F3D79B",
  ok: "#34D399",
  bad: "#F2708F",
};
export const priGradient = `linear-gradient(135deg, ${C.pri1}, ${C.pri2})`;
export const goldGradient = `linear-gradient(135deg, ${C.goldSoft}, ${C.gold})`;
export const gradText = (g = priGradient): React.CSSProperties => ({
  backgroundImage: g,
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
});

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);

// Instagram Reels güvenli alanı (1080x1920): üstte profil/ses, altta açıklama+butonlar, sağda beğeni sütunu
export const SAFE = { top: 250, bottom: 1500, left: 80, right: 940, captionTop: 1330 };
