import { AbsoluteFill, Audio, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import type { Episode } from "./episode";
import { AdBackdrop, Captions, FactBackdrop, Flash, Particles, SceneShell } from "./fx";
import { SceneView } from "./scenes";
import { clamp, fontFamily } from "./theme";
import { buildTiming, FPS, Timing } from "./timing";

// Ölçülmüş yükseklikler (dBFS, %90 RMS) → hedef seviyeye kazanç. Seslendirme hedefi ≈ -14.
const LOUD: Record<string, number> = {
  bass: -2.8, click: -29.2, heartbeat: -5.8, impact: -5.5, logohit: -9.8, pages: -25, pop: -12.7,
  riser: -8.5, shimmer: -24.7, swoosh: -16.1, tick: -33.7, whoosh: -8.3, zoom: -7.6,
};
const TARGET: Record<string, number> = {
  bass: -17, impact: -20, zoom: -21, whoosh: -22, swoosh: -24, pop: -25, click: -24, heartbeat: -21,
  tick: -26, pages: -24, riser: -21, shimmer: -24, logohit: -17,
};
const sfxVol = (k: string, rel = 1) => Math.min(1, Math.pow(10, (TARGET[k] - LOUD[k]) / 20) * rel);
const MUSIC: Record<string, { file: string; loud: number }> = {
  "ad-reels": { file: "music/ad-reels.mp3", loud: -14 },
  "ad-main": { file: "music/ad-main.mp3", loud: -15.2 },
  "fact-calm": { file: "music/fact-calm.mp3", loud: -16 },
};

type Hit = { at: number; k: string; rel?: number };
const sfxPlan = (ep: Episode, T: Timing): Hit[] => {
  const hits: Hit[] = [];
  const ad = ep.kind === "ad";
  T.scenes.forEach((s, i) => {
    const v = ep.scenes[i].visual;
    if (i > 0) hits.push({ at: s.from - 2, k: ad ? "whoosh" : "swoosh", rel: ad ? 1 : 0.8 });
    if (v.type === "hook") {
      if (ad) hits.push({ at: 0, k: "heartbeat", rel: 0.8 });
      s.words.forEach((w, j) => {
        if (j % 2 === 0 || j === s.words.length - 1) hits.push({ at: w.at, k: j === s.words.length - 1 ? "bass" : "impact", rel: ad ? 0.8 : 0.5 });
      });
    }
    if (v.type === "streak") {
      hits.push({ at: s.from + 2, k: "tick", rel: 1 });
      const step = Math.max(3, Math.floor((s.dur * 0.55) / v.days));
      hits.push({ at: s.from + (v.breakAt - 1) * step + 6, k: "impact", rel: 1.2 });
    }
    if (v.type === "phone") {
      hits.push({ at: s.from + 6, k: "click" });
      const slot = (s.dur - 14) / Math.max(1, v.cards.length);
      v.cards.forEach((_, j) => hits.push({ at: s.from + 10 + Math.round(j * slot), k: "pop" }));
    }
    if (v.type === "stat") hits.push({ at: s.from + 4, k: "zoom" }, { at: s.from + 30, k: "pop" });
    if (v.type === "ayah" || v.type === "mushaf") hits.push({ at: s.from + 6, k: "shimmer", rel: 1.2 });
    if (v.type === "mushaf") hits.push({ at: s.from + 4, k: "pages" });
    if (v.type === "list") {
      const per = (s.dur * 0.7) / v.items.length;
      v.items.forEach((_, j) => hits.push({ at: s.from + 6 + Math.round(j * per), k: "swoosh", rel: 0.8 }));
    }
    if (v.type === "cta") {
      hits.push({ at: s.from - 40, k: "riser", rel: 0.9 }, { at: s.from + 3, k: "logohit" }, { at: s.from + 5, k: "shimmer" });
    }
    if (v.type === "ayahGrid" || v.type === "surahBars") hits.push({ at: s.from + 4, k: "riser", rel: 0.6 }, { at: s.from + Math.round(s.dur * 0.42), k: "impact", rel: 0.7 }, { at: s.from + Math.round(s.dur * 0.42) + 2, k: "shimmer" });
    if (v.type === "ayahCounts" || v.type === "letters") hits.push({ at: s.from + 6, k: "tick", rel: 1.2 }, { at: s.from + Math.round(s.dur * 0.7), k: "pop" });
    if (v.type === "story" && i > 0) hits.push({ at: s.from + 2, k: "shimmer", rel: 0.7 });
    if (v.type === "illustration") hits.push({ at: s.from + 4, k: "shimmer", rel: 1.1 });
    if (v.type === "timeline") v.steps.forEach((_, j) => hits.push({ at: s.from + 4 + Math.round(j * (s.dur * 0.75) / v.steps.length), k: "pop", rel: 0.8 }));
    if (v.type === "sources") hits.push({ at: s.from + 2, k: "pop" }, { at: s.from + 30, k: "shimmer" });
  });
  // Dini videolarda efekt sesi yok (yalnızca ses + müzik). Reklamlarda parıltı/kayma/geçiş sesleri yok, vuruş ve tıklamalar kısık.
  if (ep.kind === "fact") return [];
  const BANNED = new Set(["shimmer", "riser", "whoosh", "swoosh", "zoom"]);
  return hits
    .filter((h) => h.at >= 0 && h.at < T.total && !BANNED.has(h.k))
    .map((h) => ({ ...h, rel: (h.rel ?? 1) * 0.7 }));
};

// Konuşma sırasında müziği kıs
const voiceActivity = (T: Timing, f: number) => {
  let a = 0;
  for (const s of T.scenes) {
    if (!s.words.length) continue;
    const st = s.words[0].at;
    const en = s.words[s.words.length - 1].at + 8;
    a = Math.max(a, interpolate(f, [st - 5, st, en, en + 10], [0, 1, 1, 0], clamp));
  }
  return a;
};

const AudioMix: React.FC<{ ep: Episode; T: Timing }> = ({ ep, T }) => {
  const m = MUSIC[ep.music] ?? MUSIC["ad-reels"];
  const free = Math.pow(10, ((ep.kind === "ad" ? -20 : -23) - m.loud) / 20);
  const under = Math.pow(10, ((ep.kind === "ad" ? -29 : -31) - m.loud) / 20);
  return (
    <>
      {T.scenes.map((s, i) => {
        const a = ep.audio[i];
        if (!a?.file) return null;
        return (
          <Sequence key={i} from={s.voAt} durationInFrames={Math.ceil((a.duration / (ep.voRate ?? 1) + 0.4) * FPS)} layout="none" name={`VO ${i + 1}`}>
            <Audio src={staticFile(a.file)} trimBefore={Math.max(0, Math.round(((a.lead ?? 0) - 0.04) * FPS))} volume={1} playbackRate={ep.voRate ?? 1} />
          </Sequence>
        );
      })}
      <Audio
        src={staticFile(m.file)}
        loop
        volume={(f) => {
          const fade = interpolate(f, [0, 8, T.total - 40, T.total - 2], [0, 1, 1, 0], clamp);
          return fade * (free + (under - free) * voiceActivity(T, f));
        }}
      />
      {sfxPlan(ep, T).map((h, i) => (
        <Sequence key={`sfx${i}`} from={h.at} layout="none" name={`SFX ${h.k}`}>
          <Audio src={staticFile(`sfx/${h.k}.mp3`)} volume={sfxVol(h.k, h.rel ?? 1)} />
        </Sequence>
      ))}
    </>
  );
};

const Visuals: React.FC<{ ep: Episode; T: Timing }> = ({ ep, T }) => {
  const f = useCurrentFrame();
  const hookEnd = ep.scenes[0]?.visual.type === "hook" ? T.scenes[0].from + T.scenes[0].dur : 0;
  const tension = ep.kind === "ad" ? interpolate(f, [0, Math.max(1, hookEnd), hookEnd + 30], [0.8, 0.6, 0], clamp) : 0;
  return (
    <>
      {ep.kind === "ad" ? <AdBackdrop tension={tension} /> : <FactBackdrop />}
      <Particles count={ep.kind === "ad" ? 36 : 28} color={ep.kind === "ad" ? "#B4A5FF" : "#F3D79B"} />
      {T.scenes.map((s, i) => {
        if (f < s.from - 1 || f >= s.from + s.dur + 1) return null;
        return (
          <SceneShell key={i} s={s}>
            <SceneView v={ep.scenes[i].visual} s={s} kind={ep.kind} />
          </SceneShell>
        );
      })}
      {ep.kind === "ad" && T.scenes.slice(1).map((s, i) => <Flash key={i} at={s.from} len={6} max={0.28} />)}
      <Captions T={T} accent={ep.kind === "fact" ? "gold" : "pri"} />
    </>
  );
};

export const Reel: React.FC<{ episode: Episode }> = ({ episode }) => {
  const T = buildTiming(episode);
  return (
    <AbsoluteFill style={{ fontFamily, color: "#fff", background: "#000" }}>
      <Visuals ep={episode} T={T} />
      <AudioMix ep={episode} T={T} />
    </AbsoluteFill>
  );
};
