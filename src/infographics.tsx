// İnfografik ve 2D çizim sahneleri. Tüm sayısal veriler pipeline tarafından Kur'an metninden doldurulur.
import { AbsoluteFill, interpolate, random, useCurrentFrame } from "remotion";
import type { Visual } from "./episode";
import { sp } from "./fx";
import { C, clamp, easeInOut, easeOut, gradText, goldGradient, quranFont, SAFE, serif } from "./theme";
import { TimedScene } from "./timing";

type P<T extends Visual["type"]> = { v: Extract<Visual, { type: T }>; s: TimedScene };

const Title: React.FC<{ label: string; sub?: string; local: number }> = ({ label, sub, local }) => (
  <div style={{ position: "absolute", top: SAFE.top + 10, left: SAFE.left, width: SAFE.right - SAFE.left, textAlign: "center" }}>
    <div
      style={{
        fontFamily: serif,
        fontSize: label.length > 32 ? 52 : 62,
        fontWeight: 700,
        lineHeight: 1.12,
        color: "#fff",
        opacity: sp(local),
        transform: `translateY(${(1 - sp(local)) * -24}px)`,
      }}
    >
      {label}
    </div>
    {sub ? <div style={{ marginTop: 14, fontSize: 34, fontWeight: 700, color: C.muted, opacity: sp(local - 8) }}>{sub}</div> : null}
  </div>
);

// ---------- 6236 ayet haritası ----------
export const AyahGridScene: React.FC<P<"ayahGrid">> = ({ v, s }) => {
  const f = useCurrentFrame();
  const local = f - s.from;
  const total = v.total || 6236;
  const cols = 88;
  const cell = 10;
  const W = cols * cell;
  const rows = Math.ceil(total / cols);
  const x0 = (1080 - W) / 2;
  const y0 = 470;
  const reveal = interpolate(local, [4, s.dur * 0.38], [0, total], { ...clamp, easing: easeInOut });
  const hl = interpolate(local, [s.dur * 0.42, s.dur * 0.55], [0, 1], clamp);
  const hset = new Set(v.idx);
  const dots: React.ReactElement[] = [];
  for (let i = 0; i < total; i++) {
    if (i > reveal) break;
    const x = x0 + (i % cols) * cell + cell / 2;
    const y = y0 + Math.floor(i / cols) * cell + cell / 2;
    const on = hset.has(i);
    dots.push(<rect key={i} x={x - 3} y={y - 3} width={6} height={6} rx={1.5} fill={on && hl > 0 ? C.gold : "#8F9BFF"} opacity={on ? 1 : 0.55 - hl * 0.35} />);
  }
  return (
    <AbsoluteFill>
      <Title label={v.label} sub={v.sub} local={local} />
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {dots}
        {v.idx.map((i, k) => {
          const x = x0 + (i % cols) * cell + cell / 2;
          const y = y0 + Math.floor(i / cols) * cell + cell / 2;
          const p = sp(local - s.dur * 0.42 - k * 6, 12, 0.6);
          const ring = ((local + k * 10) % 40) / 40;
          return (
            <g key={`h${k}`} opacity={p}>
              <circle cx={x} cy={y} r={14 + ring * 40} fill="none" stroke={C.gold} strokeWidth={3} opacity={(1 - ring) * 0.8} />
              <circle cx={x} cy={y} r={11 * p} fill={C.gold} />
            </g>
          );
        })}
      </svg>
      <div
        style={{
          position: "absolute",
          top: y0 + rows * cell + 26,
          width: 1080,
          textAlign: "center",
          fontSize: 34,
          fontWeight: 800,
          color: C.muted,
          letterSpacing: 1,
          opacity: interpolate(local, [6, 20], [0, 1], clamp),
        }}
      >
        {Math.round(reveal).toLocaleString("tr-TR")} / {total.toLocaleString("tr-TR")} ayet
      </div>
    </AbsoluteFill>
  );
};

// ---------- 114 sure çubuk grafiği ----------
export const SurahBarsScene: React.FC<P<"surahBars">> = ({ v, s }) => {
  const f = useCurrentFrame();
  const local = f - s.from;
  const L = v.lengths.length ? v.lengths : new Array(114).fill(10);
  const max = Math.max(...L);
  const W = 900;
  const bw = W / 114;
  const base = 1150;
  const H = 560;
  const hset = new Set(v.highlight);
  const hl = interpolate(local, [s.dur * 0.35, s.dur * 0.5], [0, 1], clamp);
  const count = Math.round(interpolate(local, [s.dur * 0.35, s.dur * 0.6], [0, v.highlight.length], clamp));
  return (
    <AbsoluteFill>
      <Title label={v.label} sub={v.sub} local={local} />
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <line x1={90} x2={990} y1={base + 2} y2={base + 2} stroke="#fff" strokeOpacity={0.25} strokeWidth={2} />
        {L.map((n, i) => {
          const grow = interpolate(local, [3 + i * 0.18, 18 + i * 0.18], [0, 1], { ...clamp, easing: easeOut });
          const h = Math.max(5, (n / max) * H) * grow;
          const on = hset.has(i + 1);
          return (
            <rect
              key={i}
              x={90 + i * bw + 0.6}
              y={base - h}
              width={bw - 1.4}
              height={h}
              rx={1.5}
              fill={on ? C.gold : "#8F9BFF"}
              opacity={on ? 0.35 + 0.65 * hl + 0.35 * (1 - hl) : 0.75 - hl * 0.5}
            />
          );
        })}
      </svg>
      <div style={{ position: "absolute", top: base + 24, left: 90, width: 900, display: "flex", justifyContent: "space-between", fontSize: 26, fontWeight: 700, color: C.muted }}>
        <span>1. sure</span>
        <span>114 sure · çubuk boyu = ayet sayısı</span>
        <span>114.</span>
      </div>
      <div
        style={{
          position: "absolute",
          top: 470,
          width: 1080,
          textAlign: "center",
          fontFamily: serif,
          fontSize: 120,
          fontWeight: 900,
          ...gradText(goldGradient),
          opacity: hl,
          transform: `scale(${0.8 + 0.2 * sp(local - s.dur * 0.35)})`,
        }}
      >
        {count}
      </div>
    </AbsoluteFill>
  );
};

// ---------- Ayet ayet kelime sayacı ----------
export const AyahCountsScene: React.FC<P<"ayahCounts">> = ({ v, s }) => {
  const f = useCurrentFrame();
  const local = f - s.from;
  const counts = v.counts.length ? v.counts : [1];
  const n = counts.length;
  const totalDots = counts.reduce((a, b) => a + b, 0);
  const span = s.dur * 0.62;
  const colW = Math.min(46, 900 / n);
  const x0 = (1080 - colW * n) / 2;
  const base = 1120;
  const dot = Math.min(34, colW - 8);
  let k = 0;
  const shown = Math.floor(interpolate(local, [8, 8 + span], [0, totalDots], clamp));
  const els: React.ReactElement[] = [];
  counts.forEach((c, i) => {
    for (let j = 0; j < c; j++) {
      const idx = k++;
      const at = 8 + (idx / totalDots) * span;
      const p = sp(local - at, 12, 0.5);
      if (local < at - 1) continue;
      els.push(
        <circle key={`${i}-${j}`} cx={x0 + i * colW + colW / 2} cy={base - 30 - j * (dot + 8)} r={(dot / 2) * p} fill={C.gold} opacity={0.95} />,
      );
    }
  });
  return (
    <AbsoluteFill>
      <Title label={v.label} local={local} />
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {counts.map((_, i) => (
          <rect key={i} x={x0 + i * colW + 4} y={base - 8} width={colW - 8} height={6} rx={3} fill="#fff" opacity={0.2} />
        ))}
        {els}
      </svg>
      <div style={{ position: "absolute", top: base + 16, left: x0, width: colW * n, display: "flex" }}>
        {counts.map((_, i) => (
          <div key={i} style={{ width: colW, textAlign: "center", fontSize: n > 16 ? 20 : 26, fontWeight: 800, color: C.muted }}>
            {i + 1}
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", top: base + 56, width: 1080, textAlign: "center", fontSize: 28, fontWeight: 700, color: C.muted }}>ayet</div>
      <div style={{ position: "absolute", top: 440, width: 1080, textAlign: "center" }}>
        <div style={{ fontFamily: serif, fontSize: 150, fontWeight: 900, lineHeight: 1, ...gradText(goldGradient) }}>{shown}</div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- 28 harf panosu ----------
const ALPHA = "ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي".split(" ");
export const LettersScene: React.FC<P<"letters">> = ({ v, s }) => {
  const f = useCurrentFrame();
  const local = f - s.from;
  const tile = 112;
  const gap = 14;
  const cols = 7;
  const W = cols * tile + (cols - 1) * gap;
  const x0 = (1080 - W) / 2;
  const span = s.dur * 0.6;
  const lit = Math.floor(interpolate(local, [8, 8 + span], [0, 28], clamp));
  return (
    <AbsoluteFill>
      <Title label={v.label} local={local} />
      <div style={{ position: "absolute", top: 420, left: x0, width: W, display: "grid", gridTemplateColumns: `repeat(${cols}, ${tile}px)`, gap, direction: "rtl" }}>
        {ALPHA.map((ch, i) => {
          const on = i < lit && (v.found[i] ?? true);
          const p = sp(local - (8 + (i / 28) * span), 12, 0.5);
          return (
            <div
              key={i}
              style={{
                width: tile,
                height: tile,
                borderRadius: 24,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: quranFont,
                fontSize: 64,
                lineHeight: 1,
                color: on ? "#1a1406" : "rgba(255,255,255,0.55)",
                background: on ? goldGradient : "rgba(255,255,255,0.05)",
                border: `2px solid ${on ? "rgba(243,215,155,0.9)" : "rgba(255,255,255,0.12)"}`,
                boxShadow: on ? `0 0 ${30 * p}px rgba(232,184,92,0.55)` : undefined,
                transform: `scale(${on ? 1 + 0.12 * (1 - p) : 1})`,
              }}
            >
              {ch}
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", top: 420 + 4 * (tile + gap) + 30, width: 1080, textAlign: "center" }}>
        <span style={{ fontFamily: serif, fontSize: 110, fontWeight: 900, ...gradText(goldGradient) }}>{lit}</span>
        <span style={{ fontFamily: serif, fontSize: 60, fontWeight: 700, color: C.muted }}> / 28</span>
      </div>
    </AbsoluteFill>
  );
};

// ---------- 2D çizimler (çizgi animasyonlu) ----------
const draw = (p: number) => ({ pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - p });
const Stars: React.FC<{ n?: number; f: number }> = ({ n = 26, f }) => (
  <>
    {new Array(n).fill(0).map((_, i) => (
      <circle key={i} cx={random(`sx${i}`) * 600} cy={random(`sy${i}`) * 330} r={1 + random(`sr${i}`) * 2.2} fill="#F3D79B" opacity={0.3 + 0.6 * (0.5 + 0.5 * Math.sin(f / 8 + i))} />
    ))}
  </>
);
const Art: React.FC<{ art: Extract<Visual, { type: "illustration" }>["art"]; local: number; dur: number }> = ({ art, local, dur }) => {
  const p = interpolate(local, [2, dur * 0.55], [0, 1], { ...clamp, easing: easeInOut });
  const glow = 0.5 + 0.5 * Math.sin(local / 12);
  const stroke = { fill: "none", stroke: "#F3D79B", strokeWidth: 5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (art) {
    case "palm":
      return (
        <g>
          <Stars f={local} />
          <path d="M470 90 a60 60 0 1 0 40 105 a48 48 0 1 1 -40 -105" fill="#F3D79B" opacity={0.85 * p} />
          <path d="M300 560 C 292 470, 292 380, 312 260" {...stroke} strokeWidth={14} {...draw(p)} />
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const a = -150 + i * 55;
            const q = interpolate(p, [0.45 + i * 0.07, 0.75 + i * 0.05], [0, 1], clamp);
            const sway = Math.sin(local / 25 + i) * 3;
            const rad = ((a + sway) * Math.PI) / 180;
            const x2 = 312 + Math.cos(rad) * 150;
            const y2 = 260 + Math.sin(rad) * 110 + 40;
            return <path key={i} d={`M312 260 Q ${312 + Math.cos(rad) * 90} ${210 + Math.sin(rad) * 60}, ${x2} ${y2}`} {...stroke} strokeWidth={7} {...draw(q)} />;
          })}
          <path d="M120 560 Q300 535 480 560" {...stroke} strokeWidth={4} opacity={0.6} {...draw(p)} />
        </g>
      );
    case "kaaba": {
      const rays = new Array(18).fill(0).map((_, i) => {
        const a = (i / 18) * Math.PI * 2;
        const q = interpolate(local, [dur * 0.25 + i * 1.5, dur * 0.55 + i * 1.5], [0, 1], { ...clamp, easing: easeOut });
        const x1 = 300 + Math.cos(a) * 290;
        const y1 = 330 + Math.sin(a) * 250;
        return (
          <g key={i}>
            <circle cx={x1} cy={y1} r={5} fill="#8F9BFF" opacity={0.8} />
            <line x1={x1} y1={y1} x2={x1 + (300 - x1) * q} y2={y1 + (330 - y1) * q} stroke="#8F9BFF" strokeWidth={2} opacity={0.55} />
          </g>
        );
      });
      return (
        <g>
          {rays}
          <g opacity={sp(local, 14, 0.8)} transform={`translate(0 ${(1 - sp(local, 14, 0.8)) * 40})`}>
            <polygon points="300,250 400,290 400,410 300,450" fill="#141414" stroke="#3a3a3a" strokeWidth={2} />
            <polygon points="300,250 200,290 200,410 300,450" fill="#0b0b0b" stroke="#3a3a3a" strokeWidth={2} />
            <polygon points="300,250 400,290 300,330 200,290" fill="#222" />
            <polygon points="200,312 300,352 400,312 400,332 300,372 200,332" fill="#E8B85C" opacity={0.95} />
          </g>
          <circle cx={300} cy={330} r={150 + glow * 12} fill="none" stroke="#E8B85C" strokeOpacity={0.18} strokeWidth={3} />
        </g>
      );
    }
    case "crescent":
      return (
        <g>
          <Stars n={40} f={local} />
          <g opacity={p} transform={`rotate(${-12 + p * 8} 300 300)`}>
            <path d="M330 120 a170 170 0 1 0 110 300 a135 135 0 1 1 -110 -300" fill="url(#gg)" />
          </g>
          <circle cx={300} cy={300} r={210 + glow * 10} fill="none" stroke="#F3D79B" strokeOpacity={0.12} strokeWidth={30} />
        </g>
      );
    case "mat":
      return (
        <g>
          <rect x={160} y={80} width={280} height={470} rx={14} {...stroke} {...draw(p)} />
          <path d="M200 520 V250 Q200 150 300 130 Q400 150 400 250 V520" {...stroke} strokeWidth={4} {...draw(interpolate(p, [0.3, 1], [0, 1], clamp))} />
          <path d="M300 170 L320 200 L300 230 L280 200 Z" fill="#E8B85C" opacity={interpolate(p, [0.7, 1], [0, 1], clamp)} />
          {new Array(9).fill(0).map((_, i) => (
            <line key={i} x1={175 + i * 31} x2={175 + i * 31} y1={552} y2={575} {...stroke} strokeWidth={3} {...draw(interpolate(p, [0.6, 1], [0, 1], clamp))} />
          ))}
        </g>
      );
    case "book":
      return (
        <g>
          {new Array(9).fill(0).map((_, i) => {
            const a = (-160 + i * 17.5) * (Math.PI / 180);
            return <line key={i} x1={300} y1={330} x2={300 + Math.cos(a) * 280} y2={330 + Math.sin(a) * 280} stroke="#F3D79B" strokeWidth={3} opacity={0.25 * p * (0.6 + 0.4 * glow)} />;
          })}
          <path d="M300 360 Q200 320 90 350 V520 Q200 490 300 530 Z" {...stroke} {...draw(p)} />
          <path d="M300 360 Q400 320 510 350 V520 Q400 490 300 530 Z" {...stroke} {...draw(p)} />
          {[0, 1, 2, 3].map((i) => (
            <g key={i} opacity={interpolate(p, [0.5 + i * 0.1, 0.8 + i * 0.05], [0, 0.7], clamp)}>
              <line x1={120} x2={270} y1={390 + i * 30} y2={385 + i * 30} stroke="#F3D79B" strokeWidth={3} />
              <line x1={330} x2={480} y1={385 + i * 30} y2={390 + i * 30} stroke="#F3D79B" strokeWidth={3} />
            </g>
          ))}
        </g>
      );
    case "chain": {
      const brk = interpolate(local, [dur * 0.45, dur * 0.65], [0, 1], { ...clamp, easing: easeOut });
      return (
        <g>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const side = i < 3 ? -1 : 1;
            const dx = side * brk * (i === 2 || i === 3 ? 90 : 50);
            const dy = brk * (i === 2 || i === 3 ? 40 : 15) * (i % 2 ? 1 : -1);
            return (
              <rect
                key={i}
                x={85 + i * 75 + dx}
                y={i % 2 ? 300 + dy : 280 + dy}
                width={110}
                height={i % 2 ? 40 : 80}
                rx={i % 2 ? 20 : 40}
                {...stroke}
                strokeWidth={10}
                stroke={i === 2 || i === 3 ? "#F3D79B" : "#9AA3C7"}
                {...draw(interpolate(p, [i * 0.08, 0.4 + i * 0.08], [0, 1], clamp))}
              />
            );
          })}
          {brk > 0 &&
            new Array(14).fill(0).map((_, i) => (
              <circle key={i} cx={300 + Math.cos(i) * brk * 140} cy={320 + Math.sin(i * 1.7) * brk * 120} r={3 + (i % 3)} fill="#F3D79B" opacity={1 - brk * 0.7} />
            ))}
        </g>
      );
    }
    case "ear":
      return (
        <g>
          {[0, 1, 2, 3, 4].map((i) => {
            const t = ((local / 45 + i / 5) % 1);
            return <circle key={i} cx={300} cy={420} r={30 + t * 260} fill="none" stroke="#F3D79B" strokeWidth={4} opacity={(1 - t) * 0.7 * p} />;
          })}
          <path d="M300 470 C 230 420, 230 360, 270 350 C 290 345, 300 360, 300 372 C 300 360, 310 345, 330 350 C 370 360, 370 420, 300 470 Z" fill="#E8B85C" opacity={p} />
        </g>
      );
  }
};

export const IllustrationScene: React.FC<P<"illustration">> = ({ v, s }) => {
  const f = useCurrentFrame();
  const local = f - s.from;
  return (
    <AbsoluteFill>
      <svg width={760} height={760} viewBox="0 0 600 600" style={{ position: "absolute", top: 270, left: 160, overflow: "visible" }}>
        <defs>
          <linearGradient id="gg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#F3D79B" />
            <stop offset="1" stopColor="#E8B85C" />
          </linearGradient>
        </defs>
        <Art art={v.art} local={local} dur={s.dur} />
      </svg>
      {v.headline ? (
        <div style={{ position: "absolute", top: 1050, left: SAFE.left, width: SAFE.right - SAFE.left, textAlign: "center" }}>
          <div style={{ fontFamily: serif, fontSize: v.headline.length > 30 ? 56 : 68, fontWeight: 700, color: "#fff", lineHeight: 1.1, opacity: sp(local - 10) }}>{v.headline}</div>
          {v.sub ? <div style={{ marginTop: 14, fontSize: 36, fontWeight: 700, color: C.muted, opacity: sp(local - 18) }}>{v.sub}</div> : null}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// ---------- Zaman çizelgesi ----------
export const TimelineScene: React.FC<P<"timeline">> = ({ v, s }) => {
  const f = useCurrentFrame();
  const local = f - s.from;
  const n = v.steps.length;
  const per = (s.dur * 0.75) / n;
  const top = v.title ? 430 : 360;
  const gapY = Math.min(190, 780 / n);
  const line = interpolate(local, [4, 4 + per * (n - 0.5)], [0, 1], { ...clamp, easing: easeInOut });
  return (
    <AbsoluteFill>
      {v.title ? <Title label={v.title} local={local} /> : null}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <line x1={190} x2={190} y1={top + 30} y2={top + 30 + (n - 1) * gapY * line} stroke={C.gold} strokeWidth={5} strokeLinecap="round" />
      </svg>
      {v.steps.map((st, i) => {
        const p = sp(local - 4 - i * per, 13, 0.6);
        return (
          <div key={i} style={{ position: "absolute", top: top + i * gapY, left: 150, width: 840, display: "flex", alignItems: "center", gap: 34, opacity: p, transform: `translateX(${(1 - p) * 60}px)` }}>
            <div
              style={{
                flex: "0 0 auto",
                width: 80,
                height: 80,
                borderRadius: 40,
                background: goldGradient,
                color: "#1a1406",
                fontSize: 38,
                fontWeight: 900,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 0 40px rgba(232,184,92,0.45)",
              }}
            >
              {i + 1}
            </div>
            <div style={{ fontSize: st.length > 30 ? 44 : 52, fontWeight: 800, color: "#fff", lineHeight: 1.15 }}>{st}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
