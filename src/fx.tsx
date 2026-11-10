import { AbsoluteFill, interpolate, random, spring, useCurrentFrame } from "remotion";
import { C, clamp, easeInOut, gradText, goldGradient, priGradient, SAFE } from "./theme";
import { FPS, norm, TimedScene, Timing } from "./timing";

export const sp = (f: number, damping = 14, mass = 0.7) => spring({ frame: f, fps: FPS, config: { damping, mass } });

// ---------- Logo (sitedeki logo) ----------
export const Logo: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 512 512">
    <defs>
      <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={C.logo1} />
        <stop offset="1" stopColor={C.logo2} />
      </linearGradient>
      <mask id="cut">
        <rect width="512" height="512" rx="112" fill="#fff" />
        <circle cx="292" cy="212" r="108" fill="#000" />
      </mask>
      <clipPath id="round">
        <rect width="512" height="512" rx="112" />
      </clipPath>
    </defs>
    <rect width="512" height="512" rx="112" fill="url(#lg)" />
    <g clipPath="url(#round)">
      <circle cx="240" cy="262" r="132" fill="#fff" mask="url(#cut)" />
      <circle cx="352" cy="164" r="26" fill={C.sun} />
    </g>
  </svg>
);

// ---------- Arka planlar ----------
const Blob: React.FC<{ x: number; y: number; r: number; color: string; ph: number; o?: number }> = ({ x, y, r, color, ph, o = 1 }) => {
  const f = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        left: x + Math.sin(f / 50 + ph) * 90 - r,
        top: y + Math.cos(f / 60 + ph) * 110 - r,
        width: r * 2,
        height: r * 2,
        borderRadius: "50%",
        background: color,
        filter: "blur(150px)",
        opacity: o,
      }}
    />
  );
};

export const AdBackdrop: React.FC<{ tension?: number }> = ({ tension = 0 }) => (
  <AbsoluteFill style={{ background: "#060812", overflow: "hidden" }}>
    <Blob x={180} y={420} r={420} color="rgba(107,92,255,0.55)" ph={0} o={1 - tension * 0.6} />
    <Blob x={920} y={1250} r={460} color="rgba(78,92,240,0.5)" ph={2} o={1 - tension * 0.6} />
    <Blob x={540} y={1900} r={380} color="rgba(255,122,89,0.22)" ph={4} />
    <Blob x={540} y={700} r={380} color="rgba(242,112,143,0.35)" ph={1} o={tension} />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 35%, rgba(0,0,0,0.7) 100%)" }} />
    <Grain />
  </AbsoluteFill>
);

// Yıldız/sekizgen geometrik desen (özgün, SVG ile üretilir)
const Pattern: React.FC<{ opacity: number }> = ({ opacity }) => {
  const f = useCurrentFrame();
  const star = (cx: number, cy: number, r: number) => {
    const pts: string[] = [];
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI / 8) * i;
      const rr = i % 2 === 0 ? r : r * 0.62;
      pts.push(`${cx + Math.cos(a) * rr},${cy + Math.sin(a) * rr}`);
    }
    return pts.join(" ");
  };
  const cells: React.ReactElement[] = [];
  const S = 180;
  for (let y = -1; y < 13; y++)
    for (let x = -1; x < 8; x++) {
      const cx = x * S + (y % 2 ? S / 2 : 0);
      const cy = y * S * 0.87;
      cells.push(<polygon key={`${x}-${y}`} points={star(cx, cy, 62)} fill="none" stroke={C.gold} strokeWidth={1.4} />);
    }
  return (
    <svg
      width={1080}
      height={1920}
      style={{ position: "absolute", inset: 0, opacity, transform: `translateY(${-(f * 0.6) % (S * 0.87 * 2)}px)` }}
    >
      {cells}
    </svg>
  );
};

export const FactBackdrop: React.FC = () => (
  <AbsoluteFill style={{ background: "#07090F", overflow: "hidden" }}>
    <Blob x={540} y={500} r={460} color="rgba(232,184,92,0.20)" ph={0} />
    <Blob x={200} y={1400} r={420} color="rgba(78,92,240,0.30)" ph={2} />
    <Blob x={950} y={1100} r={300} color="rgba(107,92,255,0.22)" ph={3} />
    <Pattern opacity={0.07} />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, rgba(0,0,0,0) 30%, rgba(0,0,0,0.8) 100%)" }} />
    <Grain />
  </AbsoluteFill>
);

// Hafif film grenı (dijital düzlüğü kırar)
const Grain: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity: 0.05, mixBlendMode: "overlay" }}>
      <svg width="1080" height="1920">
        <filter id="g">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={f % 12} />
        </filter>
        <rect width="1080" height="1920" filter="url(#g)" />
      </svg>
    </AbsoluteFill>
  );
};

// Yukarı süzülen ışık parçacıkları
export const Particles: React.FC<{ count?: number; color?: string }> = ({ count = 40, color = "#B4A5FF" }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {new Array(count).fill(0).map((_, i) => {
        const x = random(`px${i}`) * 1080;
        const speed = 0.8 + random(`ps${i}`) * 2.4;
        const size = 2 + random(`pz${i}`) * 5;
        const y = 1980 - ((random(`py${i}`) * 2000 + f * speed) % 2100);
        const tw = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(f / 9 + i));
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x + Math.sin(f / 30 + i) * 20,
              top: y,
              width: size,
              height: size,
              borderRadius: "50%",
              background: color,
              opacity: tw * 0.8,
              boxShadow: `0 0 ${size * 4}px ${color}`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

export const Flash: React.FC<{ at: number; len?: number; color?: string; max?: number }> = ({ at, len = 8, color = "#fff", max = 0.85 }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [at - 2, at, at + len], [0, max, 0], clamp);
  if (o <= 0) return null;
  return <AbsoluteFill style={{ background: color, opacity: o, mixBlendMode: "screen" }} />;
};

export const LightSweep: React.FC<{ at: number; len?: number }> = ({ at, len = 26 }) => {
  const f = useCurrentFrame();
  if (f < at || f > at + len) return null;
  const p = interpolate(f, [at, at + len], [-0.4, 1.4], { ...clamp, easing: easeInOut });
  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(105deg, rgba(255,255,255,0) ${p * 100 - 12}%, rgba(255,255,255,0.2) ${p * 100}%, rgba(255,255,255,0) ${p * 100 + 12}%)`,
        mixBlendMode: "screen",
      }}
    />
  );
};

// Darbe anlarında sönümlenen kamera sarsıntısı
export const shake = (f: number, hits: number[], amp = 12) => {
  let x = 0;
  let y = 0;
  let r = 0;
  for (const h of hits) {
    const t = f - h;
    if (t < 0 || t > 10) continue;
    const k = Math.exp(-t / 3) * amp;
    x += Math.sin(t * 2.7 + h) * k;
    y += Math.cos(t * 3.1 + h) * k;
    r += Math.sin(t * 1.9 + h) * k * 0.05;
  }
  return `translate(${x}px, ${y}px) rotate(${r}deg)`;
};

// ---------- Sahne geçişi: içeri girerken zoom + bulanıklık, sahne boyunca yavaş itme ----------
export const SceneShell: React.FC<{ s: TimedScene; children: React.ReactNode; push?: number }> = ({ s, children, push = 0.035 }) => {
  const f = useCurrentFrame();
  const local = f - s.from;
  const enter = interpolate(local, [0, 9], [0, 1], { ...clamp, easing: (t) => 1 - Math.pow(1 - t, 3) });
  const exit = interpolate(local, [s.dur - 5, s.dur], [0, 1], clamp);
  const scale = (1.12 - 0.12 * enter) * (1 + push * (local / Math.max(1, s.dur))) * (1 + exit * 0.05);
  return (
    <AbsoluteFill
      style={{
        transform: `scale(${scale})`,
        filter: `blur(${(1 - enter) * 14 + exit * 8}px)`,
        opacity: Math.min(enter * 1.4, 1 - exit * 0.6),
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

// ---------- Kelime kelime çarpan büyük yazı ----------
export const SlamWord: React.FC<{ at: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ at, children, style }) => {
  const f = useCurrentFrame() - at;
  const p = interpolate(f, [-1, 4], [0, 1], { ...clamp, easing: (t) => 1 - Math.pow(1 - t, 3) });
  const s = interpolate(p, [0, 1], [2.3, 1]);
  const settle = 1 + 0.06 * Math.exp(-Math.max(0, f - 4) / 2) * Math.sin(Math.max(0, f - 4) * 1.4);
  return (
    <span style={{ display: "inline-block", opacity: p, transform: `scale(${s * settle})`, filter: `blur(${(1 - p) * 16}px)`, ...style }}>
      {children}
    </span>
  );
};

// ---------- Seslendirmeyle senkron dinamik altyazı ----------
// Kelimeleri 1-3'lük gruplara böler; o an söylenen kelime vurgulanır.
type Group = { words: { text: string; at: number; end: number }[]; from: number; to: number };
const groupWords = (s: TimedScene): Group[] => {
  const out: Group[] = [];
  let cur: Group | null = null;
  s.words.forEach((w, i) => {
    const end = s.voAt + Math.round(w.end * FPS);
    if (!cur) cur = { words: [], from: w.at, to: end };
    cur.words.push({ text: w.text, at: w.at, end });
    cur.to = end;
    const chars = cur.words.reduce((a, x) => a + x.text.length, 0);
    const brk = /[.,!?…:;]$/.test(w.text) || cur.words.length >= 3 || chars > 16;
    if (brk || i === s.words.length - 1) {
      out.push(cur);
      cur = null;
    }
  });
  // her grup bir sonrakinin başına kadar ekranda kalsın (titreme olmasın)
  out.forEach((g, i) => {
    g.to = i < out.length - 1 ? out[i + 1].from : g.to + 10;
  });
  return out;
};

export const Captions: React.FC<{ T: Timing; accent?: "pri" | "gold"; hide?: number[] }> = ({ T, accent = "pri", hide = [] }) => {
  const f = useCurrentFrame();
  const s = T.scenes.find((x) => f >= x.from && f < x.from + x.dur);
  if (!s || hide.includes(s.index)) return null;
  const g = groupWords(s).find((x) => f >= x.from - 1 && f < x.to);
  if (!g) return null;
  const pop = sp(f - g.from, 15, 0.45);
  return (
    <div
      style={{
        position: "absolute",
        top: SAFE.captionTop,
        left: SAFE.left,
        width: SAFE.right - SAFE.left,
        display: "flex",
        justifyContent: "center",
        flexWrap: "wrap",
        gap: "0 24px",
        transform: `translateY(${(1 - pop) * 24}px) scale(${0.92 + 0.08 * pop})`,
        opacity: pop,
      }}
    >
      {g.words.map((w, i) => {
        const active = f >= w.at && f < w.end + 4;
        const said = f >= w.at;
        return (
          <span
            key={i}
            style={{
              fontSize: 66,
              fontWeight: 900,
              letterSpacing: -1,
              lineHeight: 1.15,
              color: said ? "#fff" : "rgba(255,255,255,0.55)",
              transform: `scale(${active ? 1.04 : 1})`,
              textShadow: active ? "none" : "0 4px 0 rgba(0,0,0,0.35), 0 10px 30px rgba(0,0,0,0.75)",
              ...(active ? gradText(accent === "gold" ? goldGradient : priGradient) : {}),
              ...(active ? { filter: "drop-shadow(0 6px 18px rgba(0,0,0,0.6))" } : {}),
            }}
          >
            {w.text.replace(/[,;]$/, "")}
          </span>
        );
      })}
    </div>
  );
};

export const isKey = (word: string, keys: string[]) => keys.map(norm).includes(norm(word));
