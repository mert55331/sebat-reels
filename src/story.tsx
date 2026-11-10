// Hikâye sahneleri: tam ekran, katmanlı (paralaks) 2D çizimler.
// Kural: peygamberler, Hz. Meryem ve sahabeler ASLA çizilmez; onlar mekân, ışık ve sembollerle anlatılır.
// Yalnızca izleyiciyi temsil eden yüzsüz siluetler çizilir.
import { AbsoluteFill, interpolate, random, useCurrentFrame } from "remotion";
import type { Visual } from "./episode";
import { sp } from "./fx";
import { clamp, easeInOut, SAFE, serif } from "./theme";
import { TimedScene } from "./timing";

type Story = Extract<Visual, { type: "story" }>;
type Set = Story["set"];

const Sky: React.FC<{ f: number; top?: string; bottom?: string; stars?: number; moon?: [number, number] | null; warm?: number }> = ({
  f,
  top = "#060818",
  bottom = "#1c1646",
  stars = 70,
  moon = [830, 500],
  warm = 0,
}) => (
  <g>
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={top} />
        <stop offset="1" stopColor={bottom} />
      </linearGradient>
      <radialGradient id="moonGlow">
        <stop offset="0" stopColor="#FFF3D0" stopOpacity="0.55" />
        <stop offset="1" stopColor="#FFF3D0" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="warm" cx="0.5" cy="0.62" r="0.7">
        <stop offset="0" stopColor="#FFC977" stopOpacity="0.55" />
        <stop offset="1" stopColor="#FFC977" stopOpacity="0" />
      </radialGradient>
    </defs>
    <rect width={1080} height={1920} fill="url(#sky)" />
    {new Array(stars).fill(0).map((_, i) => (
      <circle
        key={i}
        cx={random(`st${i}`) * 1080}
        cy={random(`sy${i}`) * 1100}
        r={0.8 + random(`sr${i}`) * 2.4}
        fill="#FFF7DF"
        opacity={0.25 + 0.7 * (0.5 + 0.5 * Math.sin(f / (6 + random(`sp${i}`) * 10) + i))}
      />
    ))}
    {moon ? (
      <g>
        <circle cx={moon[0]} cy={moon[1]} r={210} fill="url(#moonGlow)" />
        <path d={`M${moon[0] + 20} ${moon[1] - 70} a75 75 0 1 0 55 128 a60 60 0 1 1 -55 -128`} fill="#FFF3D0" />
      </g>
    ) : null}
    {warm > 0 ? <rect width={1080} height={1920} fill="url(#warm)" opacity={warm} /> : null}
  </g>
);

const Palm: React.FC<{ x: number; y: number; s: number; f: number; fill?: string }> = ({ x, y, s, f, fill = "#05060d" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
    <path d="M-6 0 C -10 -120, -2 -240, 14 -330 L 24 -328 C 12 -240, 8 -120, 10 0 Z" />
    {[0, 1, 2, 3, 4, 5, 6].map((i) => {
      const a = -170 + i * 27 + Math.sin(f / 30 + i) * 3;
      return <path key={i} d="M18 -330 Q 120 -385 240 -290 Q 120 -350 18 -320 Z" transform={`rotate(${a + 180} 18 -330)`} />;
    })}
  </g>
);

const Houses: React.FC<{ y: number; f: number; lit?: number; focus?: number }> = ({ y, f, lit = 0.6, focus = -1 }) => {
  const hs = [
    [40, 260, 180], [220, 200, 240], [420, 300, 160], [580, 230, 200], [780, 280, 170], [950, 210, 200],
  ];
  return (
    <g>
      {hs.map(([x, w, h], i) => (
        <g key={i}>
          <rect x={x} y={y - h} width={w} height={h + 400} fill={i % 2 ? "#0a0b18" : "#0d0e1e"} />
          <rect x={x - 6} y={y - h - 10} width={w + 12} height={12} fill="#121329" />
          {[0, 1].map((j) => {
            const on = random(`w${i}${j}`) < lit || i === focus;
            const flick = 0.85 + 0.15 * Math.sin(f / 7 + i * 3 + j);
            const big = i === focus;
            return (
              <rect
                key={j}
                x={x + 30 + j * (w / 2)}
                y={y - h + 50}
                width={big ? 56 : 34}
                height={big ? 72 : 44}
                rx={big ? 28 : 17}
                fill={on ? "#FFC977" : "#1b1c35"}
                opacity={on ? flick : 1}
                style={{ filter: on ? `drop-shadow(0 0 ${big ? 40 : 14}px #FFB54D)` : undefined }}
              />
            );
          })}
        </g>
      ))}
    </g>
  );
};

const Dunes: React.FC<{ f: number; y: number }> = ({ f, y }) => (
  <g>
    <path d={`M0 ${y} Q 270 ${y - 90 + Math.sin(f / 90) * 4} 540 ${y - 20} T 1080 ${y - 40} V 1920 H 0 Z`} fill="#1a1530" />
    <path d={`M0 ${y + 120} Q 300 ${y + 30} 620 ${y + 110} T 1080 ${y + 80} V 1920 H 0 Z`} fill="#120f24" />
    <path d={`M0 ${y + 260} Q 360 ${y + 190} 720 ${y + 250} T 1080 ${y + 230} V 1920 H 0 Z`} fill="#0a0817" />
  </g>
);

// Yüzsüz siluetler (izleyiciyi temsil eder)
const SittingFigure: React.FC<{ x: number; y: number; f: number; glow: number }> = ({ x, y, f, glow }) => {
  const breathe = Math.sin(f / 22) * 2.5;
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <radialGradient id="phone" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#bcd0ff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#bcd0ff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={0} cy={-170} r={170} fill="url(#phone)" opacity={glow} />
      <path
        d={`M-104 0 L -98 -120 Q -96 ${-196 + breathe} -46 ${-208 + breathe} L 46 ${-208 + breathe} Q 96 ${-196 + breathe} 98 -120 L 104 0 Z`}
        fill="#020308"
      />
      <rect x={-20} y={-236 + breathe} width={40} height={40} rx={14} fill="#020308" />
      <ellipse cx={0} cy={-268 + breathe * 1.2} rx={46} ry={52} fill="#020308" />
    </g>
  );
};
const SujoodFigure: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`} fill="#020308">
    <path d="M-230 0 L -230 -18 Q -226 -64 -188 -86 Q -170 -158 -112 -160 Q -40 -156 34 -96 Q 66 -72 74 -40 L 82 0 Z" />
    <circle cx={112} cy={-30} r={34} />
    <path d="M30 -60 L 150 -6" stroke="#020308" strokeWidth={26} strokeLinecap="round" />
  </g>
);
const WalkingFigure: React.FC<{ x: number; y: number; f: number; s?: number }> = ({ x, y, f, s = 1 }) => {
  const bob = Math.abs(Math.sin(f / 7)) * 6;
  return (
    <g transform={`translate(${x} ${y - bob}) scale(${s})`} fill="#03040a">
      <path d="M-30 0 L -20 -110 C -18 -150, 18 -150, 20 -110 L 34 0 Z" />
      <circle cx={0} cy={-170} r={24} />
      <line x1={40} y1={-140} x2={58} y2={4} stroke="#03040a" strokeWidth={7} strokeLinecap="round" />
    </g>
  );
};

const Room: React.FC<{ f: number; light: number; dawn?: number }> = ({ f, light, dawn = 0 }) => (
  <g>
    <rect width={1080} height={1920} fill="#07080f" />
    <g>
      <clipPath id="win">
        <rect x={280} y={360} width={520} height={600} rx={12} />
      </clipPath>
      <g clipPath="url(#win)">
        <Sky f={f} top={dawn > 0 ? "#1a1a40" : "#050716"} bottom={dawn > 0 ? "#f0a065" : "#1a1844"} stars={40} moon={dawn > 0.6 ? null : [640, 520]} />
      </g>
      <rect x={280} y={360} width={520} height={600} rx={12} fill="none" stroke="#141629" strokeWidth={22} />
      <line x1={540} x2={540} y1={360} y2={960} stroke="#141629" strokeWidth={16} />
      <line x1={280} x2={800} y1={660} y2={660} stroke="#141629" strokeWidth={16} />
      <path d="M280 960 L 120 1500 L 960 1500 L 800 960 Z" fill={dawn > 0 ? "#FFC977" : "#b9c6ff"} opacity={0.05 + light * 0.12} />
    </g>
    <rect x={0} y={1380} width={1080} height={540} fill="#05060c" />
    <rect x={120} y={1250} width={140} height={60} rx={18} fill="#10122a" />
    <rect x={120} y={1300} width={610} height={40} rx={14} fill="#0e1020" />
    <rect width={1080} height={1920} fill="#FFC977" opacity={light * 0.16} style={{ mixBlendMode: "screen" }} />
  </g>
);

const Kaaba: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <rect width={1080} height={1920} fill="#0b0b12" />
    {[0, 1, 2, 3, 4, 5, 6, 7].map((ring) => {
      const r = 210 + ring * 62;
      const n = 30 + ring * 12;
      const rot = (f * (0.35 - ring * 0.02)) % 360;
      return (
        <g key={ring} transform={`rotate(${-rot} 540 900)`}>
          {new Array(n).fill(0).map((_, i) => {
            const a = (i / n) * Math.PI * 2 + random(`k${ring}${i}`) * 0.08;
            return <circle key={i} cx={540 + Math.cos(a) * r} cy={900 + Math.sin(a) * r} r={4.5} fill="#ece7dc" opacity={0.55 + random(`ko${ring}${i}`) * 0.4} />;
          })}
        </g>
      );
    })}
    <rect x={455} y={815} width={170} height={170} fill="#050505" stroke="#2a2a2a" strokeWidth={3} transform="rotate(8 540 900)" />
    <rect x={455} y={862} width={170} height={20} fill="#E8B85C" transform="rotate(8 540 900)" />
    <circle cx={540} cy={900} r={170} fill="none" stroke="#E8B85C" strokeOpacity={0.06} strokeWidth={24} />
  </g>
);

const Market: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <Sky f={f} top="#170c26" bottom="#d9774a" stars={10} moon={null} />
    <circle cx={540} cy={1130} r={160} fill="#ffb169" opacity={0.6} />
    <rect y={1150} width={1080} height={800} fill="#120a14" />
    {[0, 1, 2, 3, 4].map((i) => {
      const x = 40 + i * 215;
      return (
        <g key={i}>
          <path d={`M${x} 1260 L ${x + 100} ${1060 + (i % 2) * 40} L ${x + 200} 1260 Z`} fill={i % 2 ? "#2a1626" : "#33192a"} />
          <line x1={x + 100} y1={1060 + (i % 2) * 40} x2={x + 100} y2={1010 + (i % 2) * 40} stroke="#33192a" strokeWidth={6} />
          <circle cx={x + 100} cy={1180} r={8} fill="#FFC977" opacity={0.6 + 0.4 * Math.sin(f / 6 + i)} />
        </g>
      );
    })}
    {new Array(16).fill(0).map((_, i) => (
      <g key={i} transform={`translate(${60 + i * 64 + Math.sin(f / 40 + i) * 6} ${1350 + (i % 3) * 30})`} fill="#07040a">
        <path d="M-16 0 L -10 -64 C -8 -84, 8 -84, 10 -64 L 16 0 Z" />
        <circle cx={0} cy={-96} r={13} />
      </g>
    ))}
  </g>
);

const Set: React.FC<{ set: Set; figure: Story["figure"]; f: number; light: number; dur: number }> = ({ set, figure, f, light, dur }) => {
  const prog = f / Math.max(1, dur);
  switch (set) {
    case "room-night":
      return (
        <g>
          <Room f={f} light={light} />
          {figure === "sitting" ? <SittingFigure x={440} y={1340} f={f} glow={1 - light * 0.6} /> : null}
          <path d="M120 1330 H 730 V 1430 H 120 Z" fill="#0b0c18" />
          {figure === "sujood" ? <SujoodFigure x={560} y={1500} /> : null}
        </g>
      );
    case "room-dawn":
      return (
        <g>
          <Room f={f} light={Math.max(light, 0.4)} dawn={0.4 + prog * 0.6} />
          <path d="M120 1330 H 730 V 1430 H 120 Z" fill="#0b0c18" />
          <path d="M300 1450 L 820 1450 L 880 1560 L 240 1560 Z" fill="#4a2028" opacity={0.95} />
          <path d="M520 1460 Q 560 1440 600 1460" stroke="#E8B85C" strokeWidth={4} fill="none" opacity={0.6} />
          {figure === "sujood" ? <SujoodFigure x={560} y={1530} /> : null}
        </g>
      );
    case "old-city":
      return (
        <g>
          <Sky f={f} warm={light * 0.6} />
          <Palm x={140} y={1180} s={1.1} f={f} />
          <Palm x={930} y={1160} s={1.25} f={f + 20} />
          <Houses y={1300} f={f} lit={0.35} focus={light > 0.5 ? 3 : -1} />
        </g>
      );
    case "desert-night":
      return (
        <g>
          <Sky f={f} warm={light * 0.5} />
          <Dunes f={f} y={1180} />
          <Palm x={700} y={1260} s={1.5} f={f} />
          {figure === "walking" ? <WalkingFigure x={260 + prog * 160} y={1430} f={f} s={1.1} /> : null}
        </g>
      );
    case "palm-alone":
      return (
        <g>
          <Sky f={f} moon={[300, 380]} warm={light * 0.5} />
          <Dunes f={f} y={1250} />
          <Palm x={600} y={1370} s={2.2} f={f} />
          <defs>
            <radialGradient id="pglow">
              <stop offset="0" stopColor="#FFC977" stopOpacity="0.6" />
              <stop offset="1" stopColor="#FFC977" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx={600} cy={1380} rx={260 + 60 * light} ry={110 + 20 * light} fill="url(#pglow)" opacity={0.3 + 0.6 * light} />
        </g>
      );
    case "market":
      return <Market f={f} />;
    case "kaaba":
      return <Kaaba f={f} />;
    case "road":
      return (
        <g>
          <Sky f={f} top="#120c2a" bottom="#c76a52" stars={20} moon={null} warm={0.3} />
          <Dunes f={f} y={1120} />
          <path d="M470 1120 L 610 1120 L 980 1920 L 100 1920 Z" fill="#0d0a1a" />
          <circle cx={540} cy={1560 - prog * 300} r={70 - prog * 30} fill="url(#warm)" opacity={0.9} />
          <circle cx={540} cy={1560 - prog * 300} r={9 - prog * 3} fill="#FFD79A" opacity={0.6 + 0.4 * Math.sin(f / 4)} />
        </g>
      );
  }
};

export const StoryScene: React.FC<{ v: Story; s: TimedScene }> = ({ v, s }) => {
  const f = useCurrentFrame();
  const local = f - s.from;
  const light = interpolate(local, [0, s.dur], [v.lightFrom, v.lightTo], { ...clamp, easing: easeInOut });
  const zoom = 1 + 0.07 * interpolate(local, [0, s.dur], [0, 1], clamp);
  const pan = interpolate(local, [0, s.dur], [v.pan === "left" ? 30 : v.pan === "right" ? -30 : 0, 0], clamp);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0, transform: `scale(${zoom}) translateX(${pan}px)` }}>
        <Set set={v.set} figure={v.figure} f={local} light={light} dur={s.dur} />
      </svg>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.55) 100%)" }} />
      {v.place ? (
        <div
          style={{
            position: "absolute",
            top: SAFE.top + 10,
            width: 1080,
            textAlign: "center",
            fontFamily: serif,
            fontSize: 44,
            fontStyle: "italic",
            letterSpacing: 2,
            color: "#F3D79B",
            opacity: sp(local - 6) * interpolate(local, [s.dur - 10, s.dur], [1, 0.6], clamp),
          }}
        >
          {v.place}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
