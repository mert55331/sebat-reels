import type { Episode, Word } from "./episode";

export const FPS = 30;
const LEAD = 0.06; // sahne başı ile konuşma arasındaki pay (sn)
const TAIL = 0.16; // konuşma sonrası pay
const LAST_TAIL = 1.1; // son sahnede logo/CTA için ek süre
const MIN_SCENE = 1.6;

export type TimedScene = {
  index: number;
  from: number; // global kare
  dur: number;
  voAt: number; // seslendirmenin başladığı global kare
  words: (Word & { at: number })[]; // at: kelimenin global karesi
};

export const buildTiming = (ep: Pick<Episode, "scenes" | "audio" | "voRate" | "endHold">) => {
  const rate = ep.voRate ?? 1;
  let acc = 0;
  const scenes: TimedScene[] = ep.scenes.map((_, i) => {
    const a = ep.audio[i] ?? { duration: 2, words: [], file: "" };
    const last = i === ep.scenes.length - 1;
    const sec = Math.max(MIN_SCENE, LEAD + a.duration / rate + (last ? LAST_TAIL + (ep.endHold ?? 0) : TAIL));
    const dur = Math.ceil(sec * FPS);
    const voAt = acc + Math.round(LEAD * FPS);
    const words = a.words.map((w) => ({ ...w, start: w.start / rate, end: w.end / rate, at: voAt + Math.round((w.start / rate) * FPS) }));
    const s = { index: i, from: acc, dur, voAt, words };
    acc += dur;
    return s;
  });
  return { scenes, total: acc };
};
export type Timing = ReturnType<typeof buildTiming>;

// Ekrandaki bir kelimeyi seslendirmedeki kelimeyle eşleştirip karesini bul
export const norm = (t: string) =>
  t
    .toLocaleLowerCase("tr")
    .replace(/[.,!?;:'’"“”…()]/g, "")
    .trim();

export const wordAt = (s: TimedScene, display: string, fallbackIndex: number, count: number) => {
  const n = norm(display);
  const numberWords: Record<string, string> = { "66": "altmış", "282": "iki", "14": "on", "5": "beş", "114": "yüz" };
  const target = numberWords[n] ?? n;
  const i = s.words.findIndex((w) => norm(w.text) === target || norm(w.text).startsWith(target));
  if (i >= 0) return s.words[i].at;
  if (!s.words.length) return s.from + Math.round((fallbackIndex / Math.max(1, count)) * s.dur * 0.6);
  const k = Math.round((fallbackIndex / Math.max(1, count - 1)) * (s.words.length - 1));
  return s.words[Math.max(0, Math.min(k, s.words.length - 1))].at;
};
