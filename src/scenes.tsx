import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import type { Visual } from "./episode";
import { Flash, LightSweep, Logo, shake, SlamWord, sp, isKey } from "./fx";
import { C, clamp, easeInOut, easeOut, fontFamily, goldGradient, gradText, priGradient, quranFont, SAFE, serif } from "./theme";
import { FPS, TimedScene, wordAt } from "./timing";
import { StoryScene } from "./story";
import { AyahCountsScene, AyahGridScene, IllustrationScene, LettersScene, SurahBarsScene, TimelineScene } from "./infographics";

type Kind = "ad" | "fact";
type P<T extends Visual["type"]> = { v: Extract<Visual, { type: T }>; s: TimedScene; kind: Kind };

const accentG = (k: Kind) => (k === "fact" ? goldGradient : priGradient);
const headFont = (k: Kind) => (k === "fact" ? serif : fontFamily);
// Metin uzunluğuna göre yazı boyutu (taşmayı önler)
export const fit = (text: string, max: number, min: number, perChar: number) =>
  Math.max(min, Math.min(max, Math.round(max - Math.max(0, text.length - 12) * perChar)));

// ---------- Görseller: gerçek uygulama ekranları ----------
const SCREENS: Record<string, { src: string; h: number }> = {
  landing: { src: "app/01-landing.png", h: 2532 },
  welcome: { src: "app/02-welcome.png", h: 2532 },
  know: { src: "app/06-know.png", h: 2532 },
  routine: { src: "app/07-routine.png", h: 2532 },
  wake: { src: "app/08-wake.png", h: 2532 },
  struggle: { src: "app/09-struggle-2.png", h: 2532 },
  why: { src: "app/10-why.png", h: 2532 },
  planTop: { src: "app/11-plan-top.png", h: 2532 },
  planFull: { src: "app/11-plan-full.png", h: 7356 },
  city: { src: "app/05-city-confirm.png", h: 2532 },
  checklist: { src: "app/checklist.jpeg", h: 2532 },
};
const CROPS: Record<string, { src: string; w: number; rect: [number, number, number, number] }> = {
  vakit: { src: "app/05-city-confirm.png", w: 1170, rect: [55, 755, 1115, 1252] },
  planHero: { src: "app/11-plan-full.png", w: 1170, rect: [57, 80, 1113, 1146] },
  firstStep: { src: "app/11-plan-full.png", w: 1170, rect: [57, 1197, 1113, 1684] },
  features: { src: "app/11-plan-full.png", w: 1170, rect: [108, 2913, 1062, 3570] },
  yolun: { src: "app/11-plan-full.png", w: 1170, rect: [57, 3671, 1113, 4591] },
  why66: { src: "app/11-plan-full.png", w: 1170, rect: [57, 4631, 1113, 5446] },
  struggle: { src: "app/09-struggle-2.png", w: 1170, rect: [55, 966, 1115, 1410] },
  checklist: { src: "app/checklist.jpeg", w: 780, rect: [18, 520, 762, 1230] },
};

const Crop: React.FC<{ k: string; width: number; style?: React.CSSProperties }> = ({ k, width, style }) => {
  const c = CROPS[k];
  const [x0, y0, x1, y1] = c.rect;
  const sc = width / (x1 - x0);
  return (
    <div
      style={{
        position: "relative",
        width,
        height: (y1 - y0) * sc,
        overflow: "hidden",
        borderRadius: 30,
        boxShadow: "0 40px 90px rgba(0,0,0,0.65), 0 0 0 2px rgba(180,190,255,0.22)",
        ...style,
      }}
    >
      <Img src={staticFile(c.src)} style={{ position: "absolute", width: c.w * sc, left: -x0 * sc, top: -y0 * sc }} />
    </div>
  );
};

// ---------- HOOK: kelime kelime çarpan yazı ----------
export const HookScene: React.FC<P<"hook">> = ({ v, s, kind }) => {
  const f = useCurrentFrame();
  const all = v.lines.join(" ").split(/\s+/);
  const charW = kind === "fact" ? 0.7 : 0.62;
  const lineSize = (l: string) => Math.min(150, Math.floor(930 / (Math.max(4, l.length) * charW)));
  const size = Math.min(...v.lines.map(lineSize));
  let idx = 0;
  const hits: number[] = [];
  const lines = v.lines.map((line) =>
    line.split(/\s+/).map((w) => {
      const at = Math.max(s.from + 2, wordAt(s, w, idx, all.length) - 2);
      idx++;
      hits.push(at);
      return { w, at };
    }),
  );
  const glow = interpolate(f - s.from, [0, s.dur], [0.4, 1], clamp);
  return (
    <AbsoluteFill style={{ transform: shake(f, hits, 9) }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse at 50% 46%, ${kind === "fact" ? "rgba(232,184,92,0.16)" : "rgba(143,155,255,0.20)"} 0%, rgba(0,0,0,0) ${45 + glow * 15}%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: SAFE.top + 40,
          left: 60,
          width: 960,
          height: 1000,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          gap: size * 0.12,
          textAlign: "center",
        }}
      >
        {lines.map((ws, li) => (
          <div key={li} style={{ display: "flex", flexWrap: "nowrap", justifyContent: "center", gap: `0 ${lineSize(v.lines[li]) * 0.24}px` }}>
            {ws.map(({ w, at }, wi) => (
              <SlamWord
                key={wi}
                at={at}
                style={{
                  fontFamily: headFont(kind),
                  fontSize: lineSize(v.lines[li]),
                  fontWeight: 900,
                  lineHeight: 1.04,
                  letterSpacing: kind === "fact" ? -1 : -lineSize(v.lines[li]) * 0.03,
                  ...(isKey(w, v.accent) ? gradText(accentG(kind)) : { color: "#fff", textShadow: "0 12px 50px rgba(0,0,0,0.7)" }),
                }}
              >
                {w}
              </SlamWord>
            ))}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ---------- STREAK: kopan zincir (problem anlatımı) ----------
export const StreakScene: React.FC<P<"streak">> = ({ v, s }) => {
  const f = useCurrentFrame();
  const local = f - s.from;
  const cols = 5;
  const step = Math.max(3, Math.floor((s.dur * 0.55) / v.days));
  const breakF = (v.breakAt - 1) * step + 6;
  const size = 150;
  return (
    <AbsoluteFill style={{ transform: shake(f, [s.from + breakF], 16) }}>
      <div style={{ position: "absolute", top: 300, height: 980, left: 0, width: 1080, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, ${size}px)`, gap: 26 }}>
          {new Array(v.days).fill(0).map((_, i) => {
            const day = i + 1;
            const t = local - i * step;
            const p = sp(t, 13, 0.5);
            const broken = day === v.breakAt;
            const after = day > v.breakAt;
            const fade = after ? interpolate(local, [breakF, breakF + 14], [1, 0.18], clamp) : 1;
            const done = !broken && !after;
            return (
              <div
                key={i}
                style={{
                  width: size,
                  height: size,
                  borderRadius: 36,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: (after ? 0.9 : p) * fade,
                  transform: `scale(${after ? 1 : 0.6 + 0.4 * p})`,
                  background: broken ? "rgba(242,112,143,0.16)" : done ? "rgba(52,211,153,0.13)" : "rgba(255,255,255,0.05)",
                  border: `3px solid ${broken ? C.bad : done ? "rgba(52,211,153,0.55)" : "rgba(255,255,255,0.12)"}`,
                  boxShadow: broken && t > 0 ? `0 0 60px rgba(242,112,143,${0.6 * p})` : undefined,
                }}
              >
                <div style={{ fontSize: 28, fontWeight: 800, color: C.muted }}>{day}. gün</div>
                <div style={{ fontSize: 62, fontWeight: 900, color: broken ? C.bad : done ? C.ok : "rgba(255,255,255,0.25)" }}>
                  {broken ? "✕" : done ? "✓" : "·"}
                </div>
              </div>
            );
          })}
        </div>
        <div
          style={{
            marginTop: 90,
            fontSize: fit(v.label, 80, 58, 0.7),
            fontWeight: 900,
            color: "#fff",
            textAlign: "center",
            width: 860,
            lineHeight: 1.1,
            opacity: sp(local - breakF - 6),
            transform: `translateY(${(1 - sp(local - breakF - 6)) * 30}px)`,
          }}
        >
          {v.label}
        </div>
      </div>
      <Flash at={s.from + breakF} color={C.bad} max={0.35} len={10} />
    </AbsoluteFill>
  );
};

// ---------- PHONE: gerçek uygulama ekranı + dışarı fırlayan kartlar ----------
const PHONE_W = 430;
const PHONE_H = Math.round((PHONE_W * 2532) / 1170);
export const PhoneScene: React.FC<P<"phone">> = ({ v, s, kind }) => {
  const f = useCurrentFrame();
  const local = f - s.from;
  const scr = SCREENS[v.screen];
  const enter = sp(local, 16, 0.9);
  const rotY = interpolate(enter, [0, 1], [-38, -8]) + Math.sin(local / 40) * 3;
  const rotX = interpolate(enter, [0, 1], [18, 6]);
  const y = interpolate(enter, [0, 1], [500, 0]);
  const imgH = (PHONE_W * scr.h) / 1170;
  const maxScroll = Math.max(0, imgH - PHONE_H);
  const sp0 = v.scroll[0] * maxScroll;
  const sp1 = v.scroll[1] * maxScroll;
  const scroll = interpolate(local, [12, s.dur - 8], [sp0, sp1], { ...clamp, easing: easeInOut });
  const cards = v.cards;
  const cardSlot = (s.dur - 14) / Math.max(1, cards.length);
  const top = v.headline ? 410 : 330;
  const phoneLeft = cards.length ? 70 : (1080 - PHONE_W) / 2 - 30;
  return (
    <AbsoluteFill>
      {v.headline ? (
        <div
          style={{
            position: "absolute",
            top: SAFE.top + 10,
            left: SAFE.left,
            width: SAFE.right - SAFE.left,
            textAlign: "center",
            fontFamily: headFont(kind),
            fontSize: fit(v.headline, 64, 48, 1.1),
            fontWeight: 900,
            lineHeight: 1.08,
            letterSpacing: -1,
            color: "#fff",
            opacity: sp(local - 3),
            transform: `translateY(${(1 - sp(local - 3)) * -30}px)`,
          }}
        >
          {v.headline}
        </div>
      ) : null}
      <div style={{ position: "absolute", top, left: phoneLeft, perspective: 1800 }}>
        <div
          style={{
            width: PHONE_W,
            height: PHONE_H,
            transform: `translateY(${y + Math.sin(local / 22) * 6}px) rotateY(${rotY}deg) rotateX(${rotX}deg)`,
            borderRadius: 66,
            padding: 14,
            background: "linear-gradient(145deg, #2b3150, #0c0f1d 60%, #222844)",
            boxShadow: "0 80px 140px rgba(0,0,0,0.7), inset 0 0 0 2px rgba(255,255,255,0.12), 0 0 120px rgba(107,123,255,0.25)",
          }}
        >
          <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: 54, overflow: "hidden", background: "#0a0e1b" }}>
            <Img src={staticFile(scr.src)} style={{ position: "absolute", left: 0, top: -scroll, width: "100%" }} />
            <div
              style={{ position: "absolute", top: 12, left: "50%", transform: "translateX(-50%)", width: 120, height: 34, borderRadius: 20, background: "#000" }}
            />
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: `linear-gradient(${110 + Math.sin(local / 30) * 10}deg, rgba(255,255,255,0) 40%, rgba(255,255,255,0.10) 50%, rgba(255,255,255,0) 60%)`,
              }}
            />
          </div>
        </div>
      </div>
      {cards.map((k, i) => {
        const at = 10 + i * cardSlot;
        const p = sp(local - at, 14, 0.8);
        const c = CROPS[k];
        const cw = c.rect[2] - c.rect[0];
        const ch = c.rect[3] - c.rect[1];
        const maxH = cards.length > 1 ? 380 : 620;
        const width = Math.min(600, Math.floor((maxH * cw) / ch));
        const cardTop = cards.length > 1 ? top + 110 + i * 420 : top + 160;
        const tilt = -8 + 5 * p;
        return (
          <div
            key={k}
            style={{
              position: "absolute",
              top: cardTop,
              left: 1010 - width,
              opacity: p,
              transform: `perspective(1600px) translateX(${(1 - p) * 300}px) translateZ(${p * 60}px) rotateY(${tilt}deg) scale(${0.7 + 0.3 * p})`,
            }}
          >
            <Crop k={k} width={width} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ---------- STAT: büyük sayı ----------
export const StatScene: React.FC<P<"stat">> = ({ v, s, kind }) => {
  const f = useCurrentFrame();
  const local = f - s.from;
  const num = Number(v.value.replace(/[^\d]/g, ""));
  const isNum = /^\d+$/.test(v.value.trim());
  const p = interpolate(local, [4, 30], [0, 1], { ...clamp, easing: easeOut });
  const shown = isNum ? Math.round(num * p).toString() : v.value;
  const size = fit(v.value, 360, 180, 30);
  const ring = interpolate(local, [0, 40], [0, 1], { ...clamp, easing: easeOut });
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <circle
          cx={540}
          cy={720}
          r={330}
          fill="none"
          stroke={kind === "fact" ? C.gold : C.pri1}
          strokeOpacity={0.35}
          strokeWidth={4}
          strokeDasharray={2 * Math.PI * 330}
          strokeDashoffset={(1 - ring) * 2 * Math.PI * 330}
          transform="rotate(-90 540 720)"
        />
        <circle cx={540} cy={720} r={380} fill="none" stroke="#fff" strokeOpacity={0.06} strokeWidth={2} />
      </svg>
      <div style={{ position: "absolute", top: 420, width: 1080, textAlign: "center" }}>
        <div
          style={{
            fontFamily: headFont(kind),
            fontSize: size,
            fontWeight: 900,
            lineHeight: 1,
            letterSpacing: -8,
            ...gradText(accentG(kind)),
            transform: `scale(${0.8 + 0.2 * sp(local, 12, 0.6)})`,
            filter: "drop-shadow(0 20px 60px rgba(0,0,0,0.5))",
          }}
        >
          {shown}
        </div>
        <div
          style={{
            marginTop: 30,
            fontSize: fit(v.label, 64, 46, 1),
            fontWeight: 900,
            color: "#fff",
            padding: "0 110px",
            lineHeight: 1.1,
            opacity: sp(local - 10),
          }}
        >
          {v.label}
        </div>
        {v.sub ? (
          <div style={{ marginTop: 22, fontSize: 40, fontWeight: 700, color: C.muted, padding: "0 130px", opacity: sp(local - 18) }}>{v.sub}</div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

// ---------- AYAH: Arapça metin (her zaman Tanzil'den) + anlam özeti ----------
const refLabel = (ref: string) => {
  const [su, ay] = ref.split(":");
  const names: Record<string, string> = { "1": "Fâtiha", "2": "Bakara", "3": "Âl-i İmrân", "4": "Nisâ", "19": "Meryem", "27": "Neml", "9": "Tevbe", "108": "Kevser", "61": "Saf", "48": "Fetih", "47": "Muhammed", "33": "Ahzâb" };
  return `${names[su] ?? `${su}. sure`} ${su}/${ay}`;
};
export const AyahScene: React.FC<P<"ayah">> = ({ v, s }) => {
  const f = useCurrentFrame();
  const local = f - s.from;
  const words = v.arabic.split(/\s+/).filter(Boolean);
  const size = fit(v.arabic, 84, 50, 0.45);
  const per = Math.max(2, Math.floor((s.dur * 0.45) / Math.max(1, words.length)));
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: SAFE.top + 20, width: 1080, display: "flex", justifyContent: "center", opacity: sp(local) }}>
        <div
          style={{
            padding: "12px 30px",
            borderRadius: 40,
            border: `2px solid rgba(232,184,92,0.5)`,
            color: C.goldSoft,
            fontSize: 34,
            fontWeight: 800,
            letterSpacing: 2,
            background: "rgba(232,184,92,0.08)",
          }}
        >
          {refLabel(v.ref).toLocaleUpperCase("tr")}
        </div>
      </div>
      <div
        dir="rtl"
        style={{
          position: "absolute",
          top: 390,
          left: 90,
          width: 900,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: `0 ${size * 0.3}px`,
          fontFamily: quranFont,
          fontSize: size,
          lineHeight: 2.0,
          color: "#fff",
        }}
      >
        {words.map((w, i) => {
          const p = interpolate(local, [6 + i * per, 6 + i * per + 10], [0, 1], clamp);
          return (
            <span key={i} style={{ opacity: p, filter: `blur(${(1 - p) * 8}px)`, textShadow: `0 0 ${30 * p}px rgba(232,184,92,0.45)` }}>
              {w}
            </span>
          );
        })}
      </div>
      <div
        style={{
          position: "absolute",
          top: 880,
          left: SAFE.left + 20,
          width: SAFE.right - SAFE.left - 40,
          padding: "30px 38px",
          borderRadius: 32,
          background: "rgba(255,255,255,0.05)",
          border: "1px solid rgba(232,184,92,0.28)",
          opacity: sp(local - 16),
          transform: `translateY(${(1 - sp(local - 16)) * 40}px)`,
        }}
      >
        <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: 3, color: C.gold, marginBottom: 10 }}>{v.label.toLocaleUpperCase("tr")}</div>
        <div style={{ fontFamily: serif, fontSize: fit(v.meaning, 46, 34, 0.18), fontWeight: 600, lineHeight: 1.25, color: "#fff" }}>{v.meaning}</div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- MUSHAF: tek ayetin kapladığı tam sayfa ----------
export const MushafScene: React.FC<P<"mushaf">> = ({ v, s }) => {
  const f = useCurrentFrame();
  const local = f - s.from;
  // Hareke/işaretler yer kaplamaz; boyutu yalnızca harflere göre hesapla
  const len = (v.arabic.match(/[ء-يٱ-ۓ\s]/g) ?? []).length || 1;
  const W = 820;
  const H = 960;
  // Kalibrasyon: Amiri Quran, satır yüksekliği 1.85 → sayfanın ~%85i dolar
  const size = Math.max(22, Math.min(60, Math.sqrt(((W - 68) * (H - 68) * 1.05) / len)));
  const reveal = interpolate(local, [6, s.dur * 0.7], [0, 1], { ...clamp, easing: easeInOut });
  const enter = sp(local, 15, 0.8);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 290, left: (1080 - W) / 2, width: W, height: H, perspective: 1600 }}>
        <div
          style={{
            width: "100%",
            height: "100%",
            borderRadius: 26,
            padding: 34,
            background: "linear-gradient(160deg, #1b1a24, #121019)",
            border: "3px solid rgba(232,184,92,0.55)",
            boxShadow: "0 60px 120px rgba(0,0,0,0.7), inset 0 0 0 10px rgba(232,184,92,0.08), 0 0 100px rgba(232,184,92,0.15)",
            transform: `rotateX(${(1 - enter) * 30}deg) translateY(${(1 - enter) * 200}px) scale(${0.85 + 0.15 * enter})`,
            opacity: enter,
            overflow: "hidden",
            position: "relative",
          }}
        >
          <div
            dir="rtl"
            style={{
              fontFamily: quranFont,
              fontSize: size,
              lineHeight: 1.85,
              color: "#F6EEDC",
              textAlign: "justify",
              textAlignLast: "center",
              WebkitMaskImage: `linear-gradient(180deg, #000 ${reveal * 100}%, rgba(0,0,0,0.08) ${reveal * 100 + 6}%)`,
              maskImage: `linear-gradient(180deg, #000 ${reveal * 100}%, rgba(0,0,0,0.08) ${reveal * 100 + 6}%)`,
            }}
          >
            {v.arabic}
          </div>
        </div>
      </div>
      <LightSweep at={s.from + Math.round(s.dur * 0.55)} len={30} />
      <div
        style={{
          position: "absolute",
          top: 290 + H + 18,
          width: 1080,
          textAlign: "center",
          fontSize: 34,
          fontWeight: 800,
          letterSpacing: 2,
          color: C.goldSoft,
          opacity: sp(local - 20),
        }}
      >
        {v.caption.toLocaleUpperCase("tr")}
      </div>
    </AbsoluteFill>
  );
};

// ---------- TEXT ----------
export const TextScene: React.FC<P<"text">> = ({ v, s, kind }) => {
  const f = useCurrentFrame();
  const local = f - s.from;
  const words = v.headline.split(/\s+/);
  const size = fit(v.headline, kind === "fact" ? 104 : 112, 64, 1.5);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: SAFE.top + 140, left: SAFE.left, width: SAFE.right - SAFE.left, height: 820, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", textAlign: "center" }}>
        {v.kicker ? (
          <div
            style={{
              fontSize: 32,
              fontWeight: 800,
              letterSpacing: 5,
              marginBottom: 26,
              ...gradText(accentG(kind)),
              opacity: sp(local),
            }}
          >
            {v.kicker.toLocaleUpperCase("tr")}
          </div>
        ) : null}
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: `0 ${size * 0.25}px` }}>
          {words.map((w, i) => {
            const at = wordAt(s, w, i, words.length) - s.from - 3;
            const p = sp(local - Math.max(2, Math.min(at, 2 + i * 4)), 16, 0.5);
            return (
              <span
                key={i}
                style={{
                  fontFamily: headFont(kind),
                  fontSize: size,
                  fontWeight: 900,
                  lineHeight: 1.06,
                  letterSpacing: kind === "fact" ? -1 : -size * 0.025,
                  color: "#fff",
                  opacity: p,
                  transform: `translateY(${(1 - p) * 40}px)`,
                  filter: `blur(${(1 - p) * 8}px)`,
                  textShadow: "0 12px 40px rgba(0,0,0,0.6)",
                }}
              >
                {w}
              </span>
            );
          })}
        </div>
        {v.sub ? (
          <div style={{ marginTop: 34, fontSize: fit(v.sub, 46, 36, 0.4), fontWeight: 700, color: C.muted, lineHeight: 1.25, opacity: sp(local - 14) }}>{v.sub}</div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

// ---------- LIST ----------
export const ListScene: React.FC<P<"list">> = ({ v, s, kind }) => {
  const f = useCurrentFrame();
  const local = f - s.from;
  const per = (s.dur * 0.7) / v.items.length;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 280, height: 1000, left: SAFE.left + 10, width: SAFE.right - SAFE.left - 20, display: "flex", flexDirection: "column", justifyContent: "center", gap: 34 }}>
        {v.title ? (
          <div style={{ textAlign: "center", fontFamily: headFont(kind), fontSize: 72, fontWeight: 900, color: "#fff", marginBottom: 20, opacity: sp(local) }}>{v.title}</div>
        ) : null}
        {v.items.map((it, i) => {
          const p = sp(local - 6 - i * per, 14, 0.6);
          return (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 28,
                padding: "38px 36px",
                borderRadius: 30,
                background: "rgba(255,255,255,0.06)",
                border: `1px solid ${kind === "fact" ? "rgba(232,184,92,0.3)" : "rgba(143,155,255,0.3)"}`,
                opacity: p,
                transform: `translateX(${(1 - p) * 120}px)`,
              }}
            >
              <div
                style={{
                  flex: "0 0 auto",
                  width: 64,
                  height: 64,
                  borderRadius: 20,
                  background: kind === "fact" ? goldGradient : priGradient,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 38,
                  fontWeight: 900,
                  color: "#0b0e1c",
                }}
              >
                {i + 1}
              </div>
              <div style={{ fontSize: fit(it, 54, 40, 0.5), fontWeight: 800, color: "#fff", lineHeight: 1.15 }}>{it}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ---------- CTA ----------
export const CtaScene: React.FC<P<"cta">> = ({ v, s }) => {
  const f = useCurrentFrame();
  const local = f - s.from;
  const logo = sp(local - 2, 11, 0.7);
  const pulse = 1 + 0.035 * Math.sin(Math.max(0, local - 30) / 4);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 38%, rgba(107,123,255,0.35), rgba(0,0,0,0) 45%)" }} />
      <div style={{ position: "absolute", top: SAFE.top + 40, width: 1080, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ transform: `scale(${0.4 + 0.6 * logo}) rotate(${(1 - logo) * -25}deg)`, opacity: logo, filter: "drop-shadow(0 30px 70px rgba(78,92,240,0.6))" }}>
          <Logo size={230} />
        </div>
        <div style={{ marginTop: 26, fontSize: 120, fontWeight: 900, letterSpacing: -4, color: "#fff", opacity: sp(local - 8) }}>Sebat</div>
        <div
          style={{
            marginTop: 26,
            padding: "0 90px",
            textAlign: "center",
            fontSize: fit(v.headline, 70, 50, 1),
            fontWeight: 900,
            lineHeight: 1.1,
            letterSpacing: -1,
            ...gradText(priGradient),
            opacity: sp(local - 14),
            transform: `translateY(${(1 - sp(local - 14)) * 30}px)`,
          }}
        >
          {v.headline}
        </div>
        {v.sub ? (
          <div style={{ marginTop: 18, padding: "0 110px", textAlign: "center", fontSize: 40, fontWeight: 700, color: C.muted, opacity: sp(local - 20) }}>{v.sub}</div>
        ) : null}
        <div
          style={{
            marginTop: 50,
            padding: "30px 64px",
            borderRadius: 999,
            background: priGradient,
            color: "#0b0e1c",
            fontSize: 46,
            fontWeight: 900,
            boxShadow: "0 24px 60px rgba(107,123,255,0.55)",
            opacity: sp(local - 26),
            transform: `scale(${(0.7 + 0.3 * sp(local - 26)) * pulse})`,
          }}
        >
          {v.button} →
        </div>
      </div>
      <Flash at={s.from + 2} len={10} max={0.5} />
    </AbsoluteFill>
  );
};

// ---------- SOURCES (dini bilgi videosu kapanışı) ----------
export const SourcesScene: React.FC<P<"sources">> = ({ v, s }) => {
  const f = useCurrentFrame();
  const local = f - s.from;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: SAFE.top + 20, width: 1080, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            padding: "16px 34px",
            borderRadius: 40,
            background: "rgba(52,211,153,0.12)",
            border: "2px solid rgba(52,211,153,0.5)",
            color: C.ok,
            fontSize: 36,
            fontWeight: 900,
            opacity: sp(local),
            transform: `scale(${0.8 + 0.2 * sp(local)})`,
          }}
        >
          ✓ {v.badge}
        </div>
        <div style={{ marginTop: 50, fontFamily: serif, fontSize: 64, fontWeight: 700, color: "#fff", opacity: sp(local - 6) }}>{v.title}</div>
        <div style={{ marginTop: 30, width: 860, display: "flex", flexDirection: "column", gap: 18 }}>
          {v.items.map((it, i) => (
            <div
              key={i}
              style={{
                fontSize: fit(it, 38, 30, 0.2),
                fontWeight: 700,
                color: "#E9E4D6",
                lineHeight: 1.25,
                padding: "20px 28px",
                borderRadius: 22,
                background: "rgba(255,255,255,0.05)",
                borderLeft: `6px solid ${C.gold}`,
                opacity: sp(local - 10 - i * 6),
                transform: `translateY(${(1 - sp(local - 10 - i * 6)) * 30}px)`,
              }}
            >
              {it}
            </div>
          ))}
        </div>
        <div style={{ marginTop: 60, display: "flex", alignItems: "center", gap: 20, opacity: sp(local - 30) }}>
          <Logo size={78} />
          <div style={{ fontSize: 44, fontWeight: 900, color: "#fff" }}>Sebat</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const SceneView: React.FC<{ v: Visual; s: TimedScene; kind: Kind }> = ({ v, s, kind }) => {
  switch (v.type) {
    case "hook":
      return <HookScene v={v} s={s} kind={kind} />;
    case "streak":
      return <StreakScene v={v} s={s} kind={kind} />;
    case "phone":
      return <PhoneScene v={v} s={s} kind={kind} />;
    case "stat":
      return <StatScene v={v} s={s} kind={kind} />;
    case "ayah":
      return <AyahScene v={v} s={s} kind={kind} />;
    case "mushaf":
      return <MushafScene v={v} s={s} kind={kind} />;
    case "text":
      return <TextScene v={v} s={s} kind={kind} />;
    case "list":
      return <ListScene v={v} s={s} kind={kind} />;
    case "cta":
      return <CtaScene v={v} s={s} kind={kind} />;
    case "sources":
      return <SourcesScene v={v} s={s} kind={kind} />;
    case "story":
      return <StoryScene v={v} s={s} />;
    case "ayahGrid":
      return <AyahGridScene v={v} s={s} />;
    case "surahBars":
      return <SurahBarsScene v={v} s={s} />;
    case "ayahCounts":
      return <AyahCountsScene v={v} s={s} />;
    case "letters":
      return <LettersScene v={v} s={s} />;
    case "illustration":
      return <IllustrationScene v={v} s={s} />;
    case "timeline":
      return <TimelineScene v={v} s={s} />;
  }
};

export { FPS };
